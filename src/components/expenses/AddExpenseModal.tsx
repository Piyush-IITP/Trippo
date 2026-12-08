'use client';

import * as React from 'react';
import { CATEGORY_META } from '@/lib/format';
import type {
  ExpenseCategory,
  ExpenseWithSplits,
  Trip,
  TripMember,
} from '@/lib/types';
import { Button } from '../ui/button';
import { Modal } from '../ui/dialog';
import { Input, Select } from '../ui/input';
import { ExpenseQuickAddBar } from './ExpenseQuickAddBar';
import { SplitParticipantsEditor } from './SplitParticipantsEditor';
import { useExpenseForm } from './use-expense-form';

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
  const form = useExpenseForm({
    open,
    onClose,
    trip,
    members,
    activeMember,
    isAdmin,
    editingExpense,
    initialNlText,
    onSaved,
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingExpense ? 'Edit Expense' : 'Add Trip Expense'}
      description="All splits run deterministically in integer paise/cents—never floating point."
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-4">
        {!editingExpense && (
          <ExpenseQuickAddBar
            value={form.nlInput}
            onChange={form.setNlInput}
            onParse={() => void form.handleParseNaturalLanguage()}
            parsing={form.parsingNl}
          />
        )}

        <form onSubmit={form.handleSubmit} className="space-y-4">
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
                value={form.title}
                onChange={(e) => form.setTitle(e.target.value)}
              />
            </div>

            <div className="sm:col-span-5">
              <label
                htmlFor="expense-amount-input"
                className="mb-1 block text-xs font-semibold text-white/75"
              >
                Amount ({form.currencySymbol}) *
              </label>
              <Input
                id="expense-amount-input"
                required
                inputMode="decimal"
                placeholder="0.00"
                value={form.amountInput}
                onChange={(e) => form.setAmountInput(e.target.value)}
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
                const active = form.category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => form.setCategory(cat)}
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
                value={form.paidById}
                onChange={(e) => form.setPaidById(e.target.value)}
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
                value={form.expenseDate}
                onChange={(e) =>
                  form.handleDateOrFixedChange(e.target.value, form.isFixedCost)
                }
              />
            </div>
          </div>

          {/* Fixed Cost + Split Type row */}
          <div className="flex flex-wrap items-center justify-between gap-3 border border-white/15 bg-white/[0.04] px-3.5 py-2.5">
            <label className="flex items-center gap-2 text-xs font-semibold text-white/85 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isFixedCost}
                onChange={(e) =>
                  form.handleDateOrFixedChange(
                    form.expenseDate,
                    e.target.checked
                  )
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
                    onClick={() => form.selectSplitMode(mode)}
                    className={`rounded-lg px-2.5 py-1 capitalize transition-all cursor-pointer ${
                      form.splitType === mode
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
          <SplitParticipantsEditor
            currency={trip.base_currency}
            splitType={form.splitType}
            totalMinor={form.totalMinor}
            selectedMemberIds={form.selectedMemberIds}
            eligibilityList={form.eligibilityList}
            isAdmin={isAdmin}
            overrideIneligible={form.overrideIneligible}
            onOverrideChange={form.setOverrideIneligible}
            exactValidation={form.exactValidation}
            percentValid={form.percentValid}
            totalPercent={form.totalPercent}
            equalPreview={form.equalPreview}
            sharesPreview={form.sharesPreview}
            percentPreview={form.percentPreview}
            shareInputs={form.shareInputs}
            percentInputs={form.percentInputs}
            exactInputs={form.exactInputs}
            onShareInputChange={form.updateShareInput}
            onPercentInputChange={form.updatePercentInput}
            onExactInputChange={form.updateExactInput}
            onToggleParticipant={form.toggleParticipant}
          />

          <div className="flex items-center justify-end gap-2 border-t border-white/15 pt-3">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={
                form.saving ||
                form.totalMinor <= 0 ||
                form.selectedMemberIds.length === 0 ||
                (form.splitType === 'exact' && !form.exactValidation.valid) ||
                (form.splitType === 'percent' && !form.percentValid) ||
                (form.splitType === 'shares' &&
                  Object.keys(form.sharesWeightsMap).length === 0)
              }
            >
              {form.saving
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
