'use client';

import {
  AlertTriangle,
  Lock,
  ShieldAlert,
  Sparkles,
  Wand2,
} from 'lucide-react';
import * as React from 'react';
import { toast } from 'sonner';
import {
  calculateEqualSplit,
  getEligibleMembers,
  getMemberEligibility,
  toMinorUnits,
  validateExactSplit,
} from '@/lib/finance';
import {
  CATEGORY_META,
  CURRENCY_CONFIG,
  formatMoney,
  toDatetimeLocalValue,
} from '@/lib/format';
import type { ParsedExpenseDraft } from '@/lib/nl-parser';
import { upsertExpense } from '@/lib/trip-store';
import type {
  ExpenseCategory,
  ExpenseWithSplits,
  SplitType,
  Trip,
  TripMember,
} from '@/lib/types';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Modal } from '../ui/dialog';
import { Input, Select } from '../ui/input';

interface AddExpenseModalProps {
  open: boolean;
  onClose: () => void;
  trip: Trip;
  members: TripMember[];
  activeMember: TripMember | null;
  isAdmin: boolean;
  editingExpense?: ExpenseWithSplits | null;
  initialNlText?: string;
  onSaved: () => void;
}

export function AddExpenseModal({
  open,
  onClose,
  trip,
  members,
  activeMember,
  isAdmin,
  editingExpense,
  initialNlText,
  onSaved,
}: AddExpenseModalProps) {
  const currencySymbol =
    CURRENCY_CONFIG[trip.base_currency]?.symbol ?? trip.base_currency;

  const [nlInput, setNlInput] = React.useState('');
  const [parsingNl, setParsingNl] = React.useState(false);

  const [title, setTitle] = React.useState('');
  const [amountInput, setAmountInput] = React.useState('');
  const [category, setCategory] = React.useState<ExpenseCategory>('food');
  const [expenseDate, setExpenseDate] = React.useState('');
  const [paidById, setPaidById] = React.useState('');
  const [splitType, setSplitType] = React.useState<SplitType>('equal');
  const [isFixedCost, setIsFixedCost] = React.useState(false);
  const [overrideIneligible, setOverrideIneligible] = React.useState(false);

  const [selectedMemberIds, setSelectedMemberIds] = React.useState<string[]>(
    []
  );
  const [exactInputs, setExactInputs] = React.useState<Record<string, string>>(
    {}
  );
  const [saving, setSaving] = React.useState(false);

  // Initialize form when modal opens or switches between new/edit
  React.useEffect(() => {
    if (!open) return;

    if (editingExpense) {
      setNlInput('');
      setTitle(editingExpense.title);
      setAmountInput((editingExpense.amount_minor / 100).toFixed(2));
      setCategory(editingExpense.category);
      setExpenseDate(toDatetimeLocalValue(editingExpense.expense_date));
      setPaidById(editingExpense.paid_by_member_id);
      setSplitType(editingExpense.split_type);
      setIsFixedCost(editingExpense.is_fixed_cost);
      setOverrideIneligible(editingExpense.override_ineligible);

      const ids = editingExpense.splits
        .filter((s) => s.share_minor > 0)
        .map((s) => s.member_id);
      setSelectedMemberIds(ids);

      const exactMap: Record<string, string> = {};
      for (const m of members) {
        const found = editingExpense.splits.find((s) => s.member_id === m.id);
        exactMap[m.id] = found ? (found.share_minor / 100).toFixed(2) : '0';
      }
      setExactInputs(exactMap);
    } else {
      const defaultDate = toDatetimeLocalValue(new Date().toISOString());
      setNlInput(initialNlText ?? '');
      setTitle('');
      setAmountInput('');
      setCategory('food');
      setExpenseDate(defaultDate);
      setPaidById(activeMember?.id ?? members[0]?.id ?? '');
      setSplitType('equal');
      setIsFixedCost(false);
      setOverrideIneligible(false);

      const eligible = getEligibleMembers(
        members,
        new Date(defaultDate || Date.now()),
        false
      );
      setSelectedMemberIds(eligible.map((m) => m.id));
      const emptyExact: Record<string, string> = {};
      members.forEach((m) => {
        emptyExact[m.id] = '';
      });
      setExactInputs(emptyExact);
    }
  }, [open, editingExpense, members, activeMember?.id, initialNlText]);

  // Re-evaluate eligibility when expenseDate or isFixedCost changes (for new expenses or non-overridden edits)
  const parsedExpenseDate = React.useMemo(() => {
    if (!expenseDate) return new Date();
    const d = new Date(expenseDate);
    return Number.isNaN(d.getTime()) ? new Date() : d;
  }, [expenseDate]);

  const eligibilityList = React.useMemo(
    () =>
      members.map((m) =>
        getMemberEligibility(m, parsedExpenseDate, isFixedCost)
      ),
    [members, parsedExpenseDate, isFixedCost]
  );

  // Auto-sync selected participants when date / fixed-cost toggles on a fresh expense
  const handleDateOrFixedChange = (nextDate: string, nextFixed: boolean) => {
    setExpenseDate(nextDate);
    setIsFixedCost(nextFixed);
    const dt = new Date(nextDate || Date.now());
    const nextEligibleIds = new Set(
      getEligibleMembers(members, dt, nextFixed).map((m) => m.id)
    );
    setSelectedMemberIds((prev) => {
      if (!overrideIneligible) {
        return members
          .filter((m) => nextEligibleIds.has(m.id))
          .map((m) => m.id);
      }
      return prev;
    });
  };

  async function handleParseNaturalLanguage(textToParse?: string) {
    const query = (textToParse ?? nlInput).trim();
    if (!query) return;
    setParsingNl(true);
    try {
      const res = await fetch('/api/parse-expense', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: query, members }),
      });
      if (!res.ok) throw new Error('Parse request failed');
      const draft = (await res.json()) as ParsedExpenseDraft;

      setTitle(draft.title);
      if (draft.amountMinor) {
        setAmountInput((draft.amountMinor / 100).toString());
      }
      setCategory(draft.category);
      if (draft.paidByMemberId) setPaidById(draft.paidByMemberId);
      setSplitType(draft.splitType);
      setIsFixedCost(draft.isFixedCost);

      if (draft.participantIds && draft.participantIds.length > 0) {
        setSelectedMemberIds(draft.participantIds);
      } else {
        const eligible = getEligibleMembers(
          members,
          parsedExpenseDate,
          draft.isFixedCost
        );
        setSelectedMemberIds(eligible.map((m) => m.id));
      }

      toast.success(
        draft.source === 'gemini'
          ? 'Smart-filled with Gemini! Verify shares below.'
          : 'Auto-filled from your description! Verify shares below.'
      );
    } catch {
      toast.error('Could not parse sentence—fill fields manually below.');
    } finally {
      setParsingNl(false);
    }
  }

  // Compute integer minor total safely
  const totalMinor = React.useMemo(() => {
    try {
      const val = toMinorUnits(amountInput || '0');
      return val > 0 ? val : 0;
    } catch {
      return 0;
    }
  }, [amountInput]);

  // Live split preview
  const equalPreview = React.useMemo(() => {
    if (splitType !== 'equal' || totalMinor <= 0 || selectedMemberIds.length === 0) {
      return {} as Record<string, number>;
    }
    return calculateEqualSplit(totalMinor, selectedMemberIds);
  }, [splitType, totalMinor, selectedMemberIds]);

  const exactSharesMinor = React.useMemo(() => {
    const out: Record<string, number> = {};
    for (const m of members) {
      if (!selectedMemberIds.includes(m.id)) {
        out[m.id] = 0;
        continue;
      }
      try {
        const val = toMinorUnits(exactInputs[m.id] || '0');
        out[m.id] = Math.max(0, val);
      } catch {
        out[m.id] = -1;
      }
    }
    return out;
  }, [members, selectedMemberIds, exactInputs]);

  const exactValidation = React.useMemo(
    () => validateExactSplit(totalMinor, exactSharesMinor),
    [totalMinor, exactSharesMinor]
  );

  function toggleParticipant(memberId: string, eligible: boolean) {
    if (!eligible && !(isAdmin && overrideIneligible)) {
      toast.error(
        isAdmin
          ? 'Enable "Admin Override" below to include an ineligible member.'
          : 'Late joiners / early leavers cannot be added to expenses outside their trip window.'
      );
      return;
    }
    setSelectedMemberIds((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId]
    );
  }

  function handleAutoFillEqualIntoExact() {
    if (totalMinor <= 0 || selectedMemberIds.length === 0) return;
    const eq = calculateEqualSplit(totalMinor, selectedMemberIds);
    const next: Record<string, string> = { ...exactInputs };
    for (const m of members) {
      next[m.id] = eq[m.id] ? (eq[m.id] / 100).toFixed(2) : '0';
    }
    setExactInputs(next);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      toast.error('Please enter an expense title');
      return;
    }
    if (totalMinor <= 0) {
      toast.error('Amount must be greater than zero');
      return;
    }
    if (!paidById) {
      toast.error('Select who paid');
      return;
    }
    if (selectedMemberIds.length === 0) {
      toast.error('Select at least one participant to split with');
      return;
    }

    let finalSplits: Array<{ member_id: string; share_minor: number }> = [];
    if (splitType === 'equal') {
      const shareMap = calculateEqualSplit(totalMinor, selectedMemberIds);
      finalSplits = Object.entries(shareMap).map(([member_id, share_minor]) => ({
        member_id,
        share_minor,
      }));
    } else {
      if (!exactValidation.valid) {
        toast.error(
          exactValidation.error || 'Exact shares must add up to total amount'
        );
        return;
      }
      finalSplits = selectedMemberIds
        .map((id) => ({
          member_id: id,
          share_minor: exactSharesMinor[id] ?? 0,
        }))
        .filter((s) => s.share_minor >= 0);
    }

    setSaving(true);
    try {
      await upsertExpense(
        trip.id,
        {
          id: editingExpense?.id,
          title: title.trim(),
          amountMinor: totalMinor,
          category,
          expenseDate: parsedExpenseDate.toISOString(),
          paidByMemberId: paidById,
          splitType,
          isFixedCost,
          overrideIneligible: isAdmin && overrideIneligible,
          createdByMemberId: activeMember?.id ?? null,
          splits: finalSplits,
        },
        activeMember?.display_name ?? 'Member'
      );
      toast.success(
        editingExpense ? 'Expense updated!' : `Added "${title.trim()}"`
      );
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save expense');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingExpense ? 'Edit Expense' : 'Add Trip Expense'}
      description="All splits run deterministically in integer paise/cents—never floating point."
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-4">
        {/* Natural Language Quick-Add */}
        {!editingExpense && (
          <div className="rounded-2xl border border-teal-200 bg-teal-50/60 p-3">
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-teal-900">
              <Sparkles className="h-3.5 w-3.5 text-orange-600" />
              Quick-Add Sentence (Optional)
            </label>
            <div className="flex gap-2">
              <Input
                placeholder='e.g. "Riya paid 2400 for Jaipur dinner split equally"'
                value={nlInput}
                onChange={(e) => setNlInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleParseNaturalLanguage();
                  }
                }}
                className="bg-white"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => handleParseNaturalLanguage()}
                disabled={parsingNl || !nlInput.trim()}
              >
                <Wand2 className="h-4 w-4 text-teal-700" />
                {parsingNl ? 'Parsing...' : 'Fill'}
              </Button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <div className="sm:col-span-7">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Description *
              </label>
              <Input
                required
                placeholder="e.g., Jaipur Dinner, Hotel Advance"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="sm:col-span-5">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Amount ({currencySymbol}) *
              </label>
              <Input
                required
                inputMode="decimal"
                placeholder="0.00"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="font-mono font-bold"
              />
            </div>
          </div>

          {/* Category Quick Pills */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Category
            </label>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(CATEGORY_META) as ExpenseCategory[]).map((cat) => {
                const meta = CATEGORY_META[cat];
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {meta.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Paid By *
              </label>
              <Select
                value={paidById}
                onChange={(e) => setPaidById(e.target.value)}
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.display_name}
                    {m.id === activeMember?.id ? ' (You)' : ''}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Expense Date & Time
              </label>
              <Input
                type="datetime-local"
                value={expenseDate}
                onChange={(e) =>
                  handleDateOrFixedChange(e.target.value, isFixedCost)
                }
              />
            </div>
          </div>

          {/* Fixed Cost + Split Type row */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isFixedCost}
                onChange={(e) =>
                  handleDateOrFixedChange(expenseDate, e.target.checked)
                }
                className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
              />
              <span>Upfront / Fixed Cost (Hotel, Train booking)</span>
            </label>

            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 text-xs font-semibold">
              {(['equal', 'exact'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setSplitType(mode);
                    if (mode === 'exact') handleAutoFillEqualIntoExact();
                  }}
                  className={`rounded-lg px-3 py-1 capitalize transition-all cursor-pointer ${
                    splitType === mode
                      ? 'bg-teal-700 text-white'
                      : 'text-slate-600'
                  }`}
                >
                  {mode} Split
                </button>
              ))}
            </div>
          </div>

          {/* Participants with Late Joiner / Early Leaver enforcement */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700">
                Split Between ({selectedMemberIds.length} selected)
              </span>

              {splitType === 'exact' && totalMinor > 0 && (
                <span
                  className={`font-mono text-xs font-bold ${
                    exactValidation.valid
                      ? 'text-emerald-700'
                      : 'text-rose-600'
                  }`}
                >
                  Remaining:{' '}
                  {formatMoney(
                    exactValidation.remainingMinor,
                    trip.base_currency
                  )}
                </span>
              )}
            </div>

            {isAdmin && eligibilityList.some((e) => !e.eligible) && (
              <label className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={overrideIneligible}
                  onChange={(e) => setOverrideIneligible(e.target.checked)}
                  className="h-4 w-4 rounded border-amber-400 text-amber-700"
                />
                <ShieldAlert className="h-4 w-4 shrink-0 text-amber-700" />
                <span>
                  Admin Override: Allow including late joiners / early leavers
                </span>
              </label>
            )}

            <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
              {eligibilityList.map(({ member, eligible, reason }) => {
                const checked = selectedMemberIds.includes(member.id);
                const disabledCheckbox =
                  !eligible && !(isAdmin && overrideIneligible);
                const equalShare = equalPreview[member.id] ?? 0;

                return (
                  <div
                    key={member.id}
                    className={`flex items-center justify-between gap-3 px-3.5 py-2.5 ${
                      !eligible && !overrideIneligible ? 'bg-slate-50/70' : ''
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
                        onChange={() => toggleParticipant(member.id, eligible)}
                        className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                      />
                      <span className="truncate text-sm font-semibold text-slate-800">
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
                      <span className="font-mono text-xs font-bold text-slate-700 tabular-nums">
                        {checked && totalMinor > 0
                          ? formatMoney(equalShare, trip.base_currency)
                          : formatMoney(0, trip.base_currency)}
                      </span>
                    ) : (
                      <div className="w-28">
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          disabled={!checked}
                          placeholder="0.00"
                          value={checked ? exactInputs[member.id] ?? '' : '0'}
                          onChange={(e) =>
                            setExactInputs((prev) => ({
                              ...prev,
                              [member.id]: e.target.value,
                            }))
                          }
                          className="h-8 text-right font-mono text-xs"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {splitType === 'exact' && !exactValidation.valid && totalMinor > 0 && (
              <div className="flex items-center gap-1.5 text-xs font-medium text-rose-600">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>
                  Exact shares must sum to{' '}
                  {formatMoney(totalMinor, trip.base_currency)} before saving.
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={
                saving ||
                totalMinor <= 0 ||
                selectedMemberIds.length === 0 ||
                (splitType === 'exact' && !exactValidation.valid)
              }
            >
              {saving
                ? 'Saving...'
                : editingExpense
                ? 'Save Changes'
                : 'Add Expense'}
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
