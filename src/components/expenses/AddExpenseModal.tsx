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
  calculatePercentSplit,
  calculateSharesSplit,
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
  const [shareInputs, setShareInputs] = React.useState<Record<string, string>>(
    {}
  );
  const [percentInputs, setPercentInputs] = React.useState<
    Record<string, string>
  >({});
  const [saving, setSaving] = React.useState(false);

  const tripTz = trip.timezone || 'Asia/Kolkata';

  // Initialize form when modal opens or switches between new/edit
  React.useEffect(() => {
    if (!open) return;

    const defaultShares: Record<string, string> = {};
    const defaultPercents: Record<string, string> = {};
    const equalPct =
      members.length > 0 ? (100 / members.length).toFixed(2) : '0';
    members.forEach((m) => {
      defaultShares[m.id] = '1';
      defaultPercents[m.id] = equalPct;
    });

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
        if (found && editingExpense.amount_minor > 0) {
          defaultPercents[m.id] = (
            (found.share_minor * 100) /
            editingExpense.amount_minor
          ).toFixed(2);
        } else {
          defaultPercents[m.id] = '0';
        }
      }
      setExactInputs(exactMap);
      setShareInputs(defaultShares);
      setPercentInputs(defaultPercents);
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
        false,
        tripTz
      );
      setSelectedMemberIds(eligible.map((m) => m.id));
      const emptyExact: Record<string, string> = {};
      const selSet = new Set(eligible.map((m) => m.id));
      const selPct =
        eligible.length > 0 ? (100 / eligible.length).toFixed(2) : '0';
      members.forEach((m) => {
        emptyExact[m.id] = '';
        defaultPercents[m.id] = selSet.has(m.id) ? selPct : '0';
      });
      setExactInputs(emptyExact);
      setShareInputs(defaultShares);
      setPercentInputs(defaultPercents);
    }
  }, [open, editingExpense, members, activeMember?.id, initialNlText, tripTz]);

  // Re-evaluate eligibility when expenseDate or isFixedCost changes (for new expenses or non-overridden edits)
  const parsedExpenseDate = React.useMemo(() => {
    if (!expenseDate) return new Date();
    const d = new Date(expenseDate);
    return Number.isNaN(d.getTime()) ? new Date() : d;
  }, [expenseDate]);

  const eligibilityList = React.useMemo(
    () =>
      members.map((m) =>
        getMemberEligibility(m, parsedExpenseDate, isFixedCost, tripTz)
      ),
    [members, parsedExpenseDate, isFixedCost, tripTz]
  );

  // Auto-sync selected participants when date / fixed-cost toggles on a fresh expense
  const handleDateOrFixedChange = (nextDate: string, nextFixed: boolean) => {
    setExpenseDate(nextDate);
    setIsFixedCost(nextFixed);
    const dt = new Date(nextDate || Date.now());
    const nextEligibleIds = new Set(
      getEligibleMembers(members, dt, nextFixed, tripTz).map((m) => m.id)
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
          draft.isFixedCost,
          tripTz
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

  // Live split previews across Equal / Shares / Percent / Exact
  const equalPreview = React.useMemo(() => {
    if (
      splitType !== 'equal' ||
      totalMinor <= 0 ||
      selectedMemberIds.length === 0
    ) {
      return {} as Record<string, number>;
    }
    return calculateEqualSplit(totalMinor, selectedMemberIds, paidById);
  }, [splitType, totalMinor, selectedMemberIds, paidById]);

  const sharesWeightsMap = React.useMemo(() => {
    const out: Record<string, number> = {};
    for (const id of selectedMemberIds) {
      const parsed = Number(shareInputs[id] ?? '1');
      if (Number.isFinite(parsed) && parsed > 0) out[id] = parsed;
    }
    return out;
  }, [selectedMemberIds, shareInputs]);

  const sharesPreview = React.useMemo(() => {
    if (
      splitType !== 'shares' ||
      totalMinor <= 0 ||
      Object.keys(sharesWeightsMap).length === 0
    ) {
      return {} as Record<string, number>;
    }
    try {
      return calculateSharesSplit(totalMinor, sharesWeightsMap, paidById);
    } catch {
      return {} as Record<string, number>;
    }
  }, [splitType, totalMinor, sharesWeightsMap, paidById]);

  const percentMap = React.useMemo(() => {
    const out: Record<string, number> = {};
    for (const id of selectedMemberIds) {
      const parsed = Number(percentInputs[id] ?? '0');
      if (Number.isFinite(parsed) && parsed >= 0) out[id] = parsed;
    }
    return out;
  }, [selectedMemberIds, percentInputs]);

  const totalPercent = React.useMemo(
    () => Object.values(percentMap).reduce((sum, p) => sum + p, 0),
    [percentMap]
  );

  const percentValid = Math.abs(totalPercent - 100) < 0.02;

  const percentPreview = React.useMemo(() => {
    if (splitType !== 'percent' || totalMinor <= 0 || !percentValid) {
      return {} as Record<string, number>;
    }
    try {
      return calculatePercentSplit(totalMinor, percentMap, paidById);
    } catch {
      return {} as Record<string, number>;
    }
  }, [splitType, totalMinor, percentValid, percentMap, paidById]);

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
      const shareMap = calculateEqualSplit(
        totalMinor,
        selectedMemberIds,
        paidById
      );
      finalSplits = Object.entries(shareMap).map(
        ([member_id, share_minor]) => ({
          member_id,
          share_minor,
        })
      );
    } else if (splitType === 'shares') {
      if (Object.keys(sharesWeightsMap).length === 0) {
        toast.error(
          'Enter positive share weights for at least one participant'
        );
        return;
      }
      const shareMap = calculateSharesSplit(
        totalMinor,
        sharesWeightsMap,
        paidById
      );
      finalSplits = Object.entries(shareMap).map(
        ([member_id, share_minor]) => ({
          member_id,
          share_minor,
        })
      );
    } else if (splitType === 'percent') {
      if (!percentValid) {
        toast.error('Percentages must add up to exactly 100%');
        return;
      }
      const shareMap = calculatePercentSplit(totalMinor, percentMap, paidById);
      finalSplits = Object.entries(shareMap).map(
        ([member_id, share_minor]) => ({
          member_id,
          share_minor,
        })
      );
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
      toast.error(
        err instanceof Error ? err.message : 'Failed to save expense'
      );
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
          <div className="border-l-2 border-emerald-400/80 bg-white/[0.04] p-3">
            <label
              htmlFor="expense-nl-input"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-emerald-300"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Quick-Add Sentence (Optional)
            </label>
            <div className="flex gap-2">
              <Input
                id="expense-nl-input"
                placeholder='e.g. "Riya paid 2400 for Jaipur dinner split equally"'
                value={nlInput}
                onChange={(e) => setNlInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleParseNaturalLanguage();
                  }
                }}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => handleParseNaturalLanguage()}
                disabled={parsingNl || !nlInput.trim()}
              >
                <Wand2 className="h-4 w-4 text-emerald-300" />
                {parsingNl ? 'Parsing...' : 'Fill'}
              </Button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <div className="sm:col-span-7">
              <label
                htmlFor="expense-title-input"
                className="mb-1 block text-xs font-semibold text-white/75"
              >
                Description *
              </label>
              <Input
                id="expense-title-input"
                required
                placeholder="e.g., Jaipur Dinner, Hotel Advance"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="sm:col-span-5">
              <label
                htmlFor="expense-amount-input"
                className="mb-1 block text-xs font-semibold text-white/75"
              >
                Amount ({currencySymbol}) *
              </label>
              <Input
                id="expense-amount-input"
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
            <span
              id="expense-category-label"
              className="mb-1.5 block text-xs font-semibold text-white/75"
            >
              Category
            </span>
            <div
              role="group"
              aria-labelledby="expense-category-label"
              className="flex flex-wrap gap-1.5"
            >
              {(Object.keys(CATEGORY_META) as ExpenseCategory[]).map((cat) => {
                const meta = CATEGORY_META[cat];
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? 'border-cyan-400/85 bg-[#061824]/85 text-white shadow-[0_0_12px_rgba(34,211,238,0.3)]'
                        : 'border-white/20 bg-white/[0.06] text-white/75 hover:border-cyan-300/50 hover:bg-cyan-400/10 hover:text-white'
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
              <label
                htmlFor="expense-paidby-select"
                className="mb-1 block text-xs font-semibold text-white/75"
              >
                Paid By *
              </label>
              <Select
                id="expense-paidby-select"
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
              <label
                htmlFor="expense-date-input"
                className="mb-1 block text-xs font-semibold text-white/75"
              >
                Expense Date &amp; Time
              </label>
              <Input
                id="expense-date-input"
                type="datetime-local"
                value={expenseDate}
                onChange={(e) =>
                  handleDateOrFixedChange(e.target.value, isFixedCost)
                }
              />
            </div>
          </div>

          {/* Fixed Cost + Split Type row */}
          <div className="flex flex-wrap items-center justify-between gap-3 border border-white/15 bg-white/[0.04] px-3.5 py-2.5">
            <label className="flex items-center gap-2 text-xs font-semibold text-white/85 cursor-pointer">
              <input
                type="checkbox"
                checked={isFixedCost}
                onChange={(e) =>
                  handleDateOrFixedChange(expenseDate, e.target.checked)
                }
                className="h-4 w-4 rounded border-white/30 accent-emerald-400"
              />
              <span>Upfront / Fixed Cost (Hotel, Train booking)</span>
            </label>

            <div className="inline-flex flex-wrap border border-white/15 bg-black/50 p-0.5 text-xs font-semibold">
              {(['equal', 'shares', 'percent', 'exact'] as const).map(
                (mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      setSplitType(mode);
                      if (mode === 'exact') handleAutoFillEqualIntoExact();
                      if (mode === 'percent' && selectedMemberIds.length > 0) {
                        const nextPct: Record<string, string> = {};
                        const evenPct = (
                          100 / selectedMemberIds.length
                        ).toFixed(2);
                        members.forEach((m) => {
                          nextPct[m.id] = selectedMemberIds.includes(m.id)
                            ? evenPct
                            : '0';
                        });
                        setPercentInputs(nextPct);
                      }
                    }}
                    className={`rounded-lg px-2.5 py-1 capitalize transition-all cursor-pointer ${
                      splitType === mode
                        ? 'border border-cyan-400/80 bg-[#061824]/85 text-white shadow-[0_0_10px_rgba(34,211,238,0.28)]'
                        : 'text-white/65 hover:text-white'
                    }`}
                  >
                    {mode}
                  </button>
                )
              )}
            </div>
          </div>

          {/* Participants with Late Joiner / Early Leaver enforcement */}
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
                  Remaining:{' '}
                  {formatMoney(
                    exactValidation.remainingMinor,
                    trip.base_currency
                  )}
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
                  onChange={(e) => setOverrideIneligible(e.target.checked)}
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
                        onChange={() => toggleParticipant(member.id, eligible)}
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
                          ? formatMoney(equalShare, trip.base_currency)
                          : formatMoney(0, trip.base_currency)}
                      </span>
                    ) : splitType === 'shares' ? (
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-white/65 tabular-nums">
                          {checked && totalMinor > 0
                            ? formatMoney(
                                sharesPreview[member.id] ?? 0,
                                trip.base_currency
                              )
                            : formatMoney(0, trip.base_currency)}
                        </span>
                        <div className="w-20">
                          <Input
                            type="number"
                            step="0.5"
                            min="0"
                            aria-label={`${member.display_name} weight share`}
                            disabled={!checked}
                            placeholder="1"
                            value={
                              checked ? (shareInputs[member.id] ?? '1') : '0'
                            }
                            onChange={(e) =>
                              setShareInputs((prev) => ({
                                ...prev,
                                [member.id]: e.target.value,
                              }))
                            }
                            className="h-8 text-right font-mono text-xs"
                          />
                        </div>
                      </div>
                    ) : splitType === 'percent' ? (
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-white/65 tabular-nums">
                          {checked && totalMinor > 0 && percentValid
                            ? formatMoney(
                                percentPreview[member.id] ?? 0,
                                trip.base_currency
                              )
                            : formatMoney(0, trip.base_currency)}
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
                            value={
                              checked ? (percentInputs[member.id] ?? '') : '0'
                            }
                            onChange={(e) =>
                              setPercentInputs((prev) => ({
                                ...prev,
                                [member.id]: e.target.value,
                              }))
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

            <div aria-live="polite" className="min-h-[1rem]">
              {splitType === 'exact' &&
                !exactValidation.valid &&
                totalMinor > 0 && (
                  <div
                    id="expense-split-error"
                    role="alert"
                    className="flex items-center gap-1.5 text-xs font-medium text-rose-300"
                  >
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      Exact shares must sum to{' '}
                      {formatMoney(totalMinor, trip.base_currency)} before
                      saving.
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

          <div className="flex items-center justify-end gap-2 border-t border-white/15 pt-3">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={
                saving ||
                totalMinor <= 0 ||
                selectedMemberIds.length === 0 ||
                (splitType === 'exact' && !exactValidation.valid) ||
                (splitType === 'percent' && !percentValid) ||
                (splitType === 'shares' &&
                  Object.keys(sharesWeightsMap).length === 0)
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
