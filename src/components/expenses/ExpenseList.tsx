'use client';

import {
  Edit3,
  Pin,
  Plus,
  Receipt,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import * as React from 'react';
import { toast } from 'sonner';
import { isSettlementExpense } from '@/lib/finance';
import {
  CATEGORY_META,
  formatDateTimeReadable,
  formatMoney,
} from '@/lib/format';
import { deleteExpense } from '@/lib/trip-store';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import type {
  ExpenseCategory,
  ExpenseWithSplits,
  Trip,
  TripMember,
} from '@/lib/types';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card, CardContent } from '../ui/card';
import { Input, Select } from '../ui/input';

interface ExpenseListProps {
  trip: Trip;
  members: TripMember[];
  expenses: ExpenseWithSplits[];
  actorName: string;
  onAddNew: () => void;
  onEdit: (expense: ExpenseWithSplits) => void;
  onChanged: () => void;
}

export function ExpenseList({
  trip,
  members,
  expenses,
  actorName,
  onAddNew,
  onEdit,
  onChanged,
}: ExpenseListProps) {
  const isClosed = trip.status === 'closed';
  const [search, setSearch] = React.useState('');
  const [categoryFilter, setCategoryFilter] = React.useState<
    'all' | ExpenseCategory
  >('all');
  const [fixedOnly, setFixedOnly] = React.useState(false);

  const memberById = React.useMemo(
    () => new Map(members.map((m) => [m.id, m])),
    [members]
  );

  const spendingCount = expenses.filter((e) => !isSettlementExpense(e)).length;

  const debouncedSearch = useDebouncedValue(search, 180);

  const filtered = expenses.filter((exp) => {
    const matchCategory =
      categoryFilter === 'all' || exp.category === categoryFilter;
    const matchFixed = !fixedOnly || exp.is_fixed_cost;
    const q = debouncedSearch.trim().toLowerCase();
    const payerName =
      memberById.get(exp.paid_by_member_id)?.display_name.toLowerCase() ?? '';
    const matchSearch =
      !q || exp.title.toLowerCase().includes(q) || payerName.includes(q);
    return matchCategory && matchFixed && matchSearch;
  });

  async function handleDelete(exp: ExpenseWithSplits) {
    try {
      await deleteExpense(trip.id, exp.id, actorName);
      toast.success(`Deleted "${exp.title}"`);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 border-y border-white/15 bg-black/45 p-4 backdrop-blur-2xl sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-bold text-white">
            Trip Expenses ({spendingCount})
          </h3>
          <p className="text-xs text-white/60">
            Upfront fixed costs, equal splits, and exact custom splits.
          </p>
        </div>

        {!isClosed && (
          <Button onClick={onAddNew}>
            <Plus className="h-4 w-4" />
            Add Expense
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
        <div className="relative sm:col-span-5">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-white/45" />
          <Input
            placeholder="Search expense or payer..."
            aria-label="Search expenses by title or payer"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="sm:col-span-4">
          <Select
            aria-label="Filter expenses by category"
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as 'all' | ExpenseCategory)
            }
          >
            <option value="all">All Categories</option>
            {(Object.keys(CATEGORY_META) as ExpenseCategory[]).map((c) => (
              <option key={c} value={c}>
                {CATEGORY_META[c].label}
              </option>
            ))}
          </Select>
        </div>
        <label className="flex items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/[0.06] px-3 py-2 text-xs font-semibold text-white/85 sm:col-span-3 cursor-pointer">
          <input
            type="checkbox"
            checked={fixedOnly}
            onChange={(e) => setFixedOnly(e.target.checked)}
            className="h-4 w-4 rounded border-white/30 accent-emerald-400"
          />
          Fixed Costs Only
        </label>
      </div>

      {filtered.length === 0 ? (
        <Card className="border-dashed border-white/20">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white">
              <Receipt className="h-5 w-5" />
            </div>
            <p className="text-sm font-bold text-white">
              {expenses.length === 0
                ? 'No expenses recorded yet'
                : 'No expenses match your filter'}
            </p>
            <p className="mt-1 text-xs text-white/60">
              Add shared hotels, meals, cabs, or activities in 2 taps.
            </p>
            {!isClosed && expenses.length === 0 && (
              <Button size="sm" className="mt-4" onClick={onAddNew}>
                <Plus className="h-4 w-4" />
                Add First Expense
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((exp) => {
            const payer = memberById.get(exp.paid_by_member_id);
            const catMeta = CATEGORY_META[exp.category] ?? CATEGORY_META.other;

            return (
              <Card
                key={exp.id}
                className="transition-colors hover:border-white/35"
              >
                <CardContent className="p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h4 className="text-sm font-bold text-white sm:text-base">
                          {exp.title}
                        </h4>
                        {isSettlementExpense(exp) ? (
                          <Badge variant="success">Settlement</Badge>
                        ) : (
                          <>
                            <span
                              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${catMeta.bgClass}`}
                            >
                              {catMeta.label}
                            </span>
                            {exp.is_fixed_cost && (
                              <Badge variant="indigo">
                                <Pin className="h-3 w-3" />
                                Fixed Cost
                              </Badge>
                            )}
                            {exp.override_ineligible && (
                              <Badge variant="warning">
                                <ShieldAlert className="h-3 w-3" />
                                Admin Override
                              </Badge>
                            )}
                          </>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/60">
                        <span>
                          Paid by{' '}
                          <span className="font-bold text-white">
                            {payer?.display_name ?? 'Member'}
                          </span>
                        </span>
                        <span>•</span>
                        <span>{formatDateTimeReadable(exp.expense_date)}</span>
                        <span>•</span>
                        <span className="capitalize">
                          {exp.split_type} split
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {exp.splits
                          .filter((s) => s.share_minor > 0)
                          .map((s) => {
                            const participant = memberById.get(s.member_id);
                            return (
                              <span
                                key={s.id}
                                className="inline-flex items-center gap-1 border border-white/15 bg-white/[0.06] px-2 py-0.5 text-[11px] font-medium text-white/85 tabular-nums"
                              >
                                {participant?.display_name ?? 'Member'}:{' '}
                                <span className="font-mono font-semibold text-white">
                                  {formatMoney(
                                    s.share_minor,
                                    trip.base_currency,
                                    { compactDecimals: true }
                                  )}
                                </span>
                              </span>
                            );
                          })}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                      <div className="font-mono text-lg font-extrabold text-white tabular-nums">
                        {formatMoney(exp.amount_minor, trip.base_currency)}
                      </div>

                      {!isClosed && (
                        <div className="flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => onEdit(exp)}
                            aria-label={`Edit ${exp.title}`}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDelete(exp)}
                            aria-label={`Delete ${exp.title}`}
                            className="text-rose-300 hover:bg-rose-500/20 hover:text-rose-200"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
