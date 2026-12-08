'use client';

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
import { CURRENCY_CONFIG, toDatetimeLocalValue } from '@/lib/format';
import type { ParsedExpenseDraft } from '@/lib/nl-parser';
import { upsertExpense } from '@/lib/trip-store';
import type {
  ExpenseCategory,
  ExpenseWithSplits,
  SplitType,
  Trip,
  TripMember,
} from '@/lib/types';

export interface UseExpenseFormParams {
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

function mapSharesToSplits(
  shareMap: Record<string, number>
): Array<{ member_id: string; share_minor: number }> {
  return Object.entries(shareMap).map(([member_id, share_minor]) => ({
    member_id,
    share_minor,
  }));
}

/**
 * Manages expense form state, member eligibility rules, deterministic split
 * previews, optional NL quick-fill, and validated submission.
 */
export function useExpenseForm({
  open,
  onClose,
  trip,
  members,
  activeMember,
  isAdmin,
  editingExpense,
  initialNlText,
  onSaved,
}: UseExpenseFormParams) {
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
      return;
    }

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
  }, [open, editingExpense, members, activeMember?.id, initialNlText, tripTz]);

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

  const totalMinor = React.useMemo(() => {
    try {
      const val = toMinorUnits(amountInput || '0');
      return val > 0 ? val : 0;
    } catch {
      return 0;
    }
  }, [amountInput]);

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

  function selectSplitMode(mode: SplitType) {
    setSplitType(mode);
    if (mode === 'exact') handleAutoFillEqualIntoExact();
    if (mode === 'percent' && selectedMemberIds.length > 0) {
      const nextPct: Record<string, string> = {};
      const evenPct = (100 / selectedMemberIds.length).toFixed(2);
      members.forEach((m) => {
        nextPct[m.id] = selectedMemberIds.includes(m.id) ? evenPct : '0';
      });
      setPercentInputs(nextPct);
    }
  }

  function buildValidatedSplits(): Array<{
    member_id: string;
    share_minor: number;
  }> | null {
    if (splitType === 'equal') {
      return mapSharesToSplits(
        calculateEqualSplit(totalMinor, selectedMemberIds, paidById)
      );
    }
    if (splitType === 'shares') {
      if (Object.keys(sharesWeightsMap).length === 0) {
        toast.error(
          'Enter positive share weights for at least one participant'
        );
        return null;
      }
      return mapSharesToSplits(
        calculateSharesSplit(totalMinor, sharesWeightsMap, paidById)
      );
    }
    if (splitType === 'percent') {
      if (!percentValid) {
        toast.error('Percentages must add up to exactly 100%');
        return null;
      }
      return mapSharesToSplits(
        calculatePercentSplit(totalMinor, percentMap, paidById)
      );
    }
    if (!exactValidation.valid) {
      toast.error(
        exactValidation.error || 'Exact shares must add up to total amount'
      );
      return null;
    }
    return selectedMemberIds
      .map((id) => ({
        member_id: id,
        share_minor: exactSharesMinor[id] ?? 0,
      }))
      .filter((s) => s.share_minor >= 0);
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

    const finalSplits = buildValidatedSplits();
    if (!finalSplits) return;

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

  return {
    currencySymbol,
    nlInput,
    setNlInput,
    parsingNl,
    title,
    setTitle,
    amountInput,
    setAmountInput,
    category,
    setCategory,
    expenseDate,
    paidById,
    setPaidById,
    splitType,
    isFixedCost,
    overrideIneligible,
    setOverrideIneligible,
    selectedMemberIds,
    exactInputs,
    shareInputs,
    percentInputs,
    saving,
    eligibilityList,
    totalMinor,
    equalPreview,
    sharesWeightsMap,
    sharesPreview,
    totalPercent,
    percentValid,
    percentPreview,
    exactValidation,
    updateShareInput: (id: string, val: string) =>
      setShareInputs((prev) => ({ ...prev, [id]: val })),
    updatePercentInput: (id: string, val: string) =>
      setPercentInputs((prev) => ({ ...prev, [id]: val })),
    updateExactInput: (id: string, val: string) =>
      setExactInputs((prev) => ({ ...prev, [id]: val })),
    handleDateOrFixedChange,
    handleParseNaturalLanguage,
    selectSplitMode,
    toggleParticipant,
    handleSubmit,
  };
}
