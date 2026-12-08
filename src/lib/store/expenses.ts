import { validateExactSplit } from '../finance';
import { createSupabaseBrowserClient } from '../supabase/client';
import type { ExpenseWithSplits, TripMember } from '../types';
import {
  generateId,
  getActiveProfile,
  prependLocalActivity,
  updateLocalBundle,
  type UpsertExpenseInput,
} from './shared';

/** Creates or updates an expense after verifying deterministic minor-unit split totals. */
export async function upsertExpense(
  tripId: string,
  input: UpsertExpenseInput,
  actorName: string
): Promise<string> {
  const shareRecord: Record<string, number> = {};
  for (const s of input.splits) {
    shareRecord[s.member_id] = s.share_minor;
  }
  const check = validateExactSplit(input.amountMinor, shareRecord);
  if (!check.valid) {
    throw new Error(check.error || 'Expense splits must sum to total amount');
  }

  const activeProfile = getActiveProfile();
  const supabase = createSupabaseBrowserClient();
  if (supabase) {
    const rpcPayload = (
      splitTypeOverride: UpsertExpenseInput['splitType']
    ) => ({
      p_expense_id: input.id ?? null,
      p_trip_id: tripId,
      p_title: input.title.trim(),
      p_amount_minor: input.amountMinor,
      p_category: input.category,
      p_expense_date: input.expenseDate,
      p_paid_by_member_id: input.paidByMemberId,
      p_split_type: splitTypeOverride,
      p_is_fixed_cost: input.isFixedCost,
      p_override_ineligible: input.overrideIneligible,
      p_created_by_member_id: input.createdByMemberId,
      p_splits: input.splits,
      p_actor_name: actorName,
      p_profile_id: activeProfile?.id ?? null,
    });
    const { data, error } = await supabase.rpc(
      'upsert_expense_with_splits',
      rpcPayload(input.splitType)
    );
    if (error) {
      if (
        (input.splitType === 'shares' || input.splitType === 'percent') &&
        error.message.includes('split_type')
      ) {
        const retry = await supabase.rpc(
          'upsert_expense_with_splits',
          rpcPayload('exact')
        );
        if (retry.error) throw new Error(retry.error.message);
        return retry.data as string;
      }
      throw new Error(error.message);
    }
    return data as string;
  }

  const now = new Date().toISOString();
  const expenseId = input.id ?? generateId();

  updateLocalBundle(tripId, (bundle) => {
    const existing = bundle.expenses.find((e) => e.id === expenseId);
    const nextExpense: ExpenseWithSplits = {
      id: expenseId,
      trip_id: tripId,
      title: input.title.trim(),
      amount_minor: input.amountMinor,
      category: input.category,
      expense_date: input.expenseDate,
      paid_by_member_id: input.paidByMemberId,
      split_type: input.splitType,
      is_fixed_cost: input.isFixedCost,
      override_ineligible: input.overrideIneligible,
      created_by_member_id:
        existing?.created_by_member_id ?? input.createdByMemberId,
      created_at: existing?.created_at ?? now,
      updated_at: now,
      splits: input.splits.map((s) => ({
        id: generateId(),
        expense_id: expenseId,
        member_id: s.member_id,
        share_minor: s.share_minor,
      })),
    };

    const nextExpenses = existing
      ? bundle.expenses.map((e) => (e.id === expenseId ? nextExpense : e))
      : [nextExpense, ...bundle.expenses];

    return {
      ...bundle,
      expenses: nextExpenses,
      activities: prependLocalActivity(
        bundle,
        actorName,
        `${existing ? 'Updated' : 'Added'} expense "${nextExpense.title}"`
      ),
    };
  });

  return expenseId;
}

/** Records a direct repayment between two members as a tagged `[Settlement]` entry. */
export async function markSettlementPaid(params: {
  tripId: string;
  fromMember: TripMember;
  toMember: TripMember;
  amountMinor: number;
  actorName: string;
  method?: 'Bank / UPI' | 'Bank Transfer' | 'UPI';
}): Promise<string> {
  const methodLabel = params.method ?? 'Bank / UPI';
  const title = `[Settlement] ${params.fromMember.display_name} → ${params.toMember.display_name} (${methodLabel})`;
  return upsertExpense(
    params.tripId,
    {
      title,
      amountMinor: params.amountMinor,
      category: 'other',
      expenseDate: new Date().toISOString(),
      paidByMemberId: params.fromMember.id,
      splitType: 'exact',
      isFixedCost: false,
      overrideIneligible: true,
      createdByMemberId: params.fromMember.id,
      splits: [
        {
          member_id: params.toMember.id,
          share_minor: params.amountMinor,
        },
      ],
    },
    params.actorName
  );
}

/** Deletes an expense (or reopens a recorded settlement) from Supabase or local storage. */
export async function deleteExpense(
  tripId: string,
  expenseId: string,
  actorName: string
): Promise<void> {
  const activeProfile = getActiveProfile();
  const supabase = createSupabaseBrowserClient();
  if (supabase) {
    const { error } = await supabase.rpc('delete_expense_rpc', {
      p_trip_id: tripId,
      p_expense_id: expenseId,
      p_actor_name: actorName,
      p_profile_id: activeProfile?.id ?? null,
    });
    if (error) throw new Error(error.message);
    return;
  }

  updateLocalBundle(tripId, (bundle) => {
    const existing = bundle.expenses.find((e) => e.id === expenseId);
    return {
      ...bundle,
      expenses: bundle.expenses.filter((e) => e.id !== expenseId),
      activities: existing
        ? prependLocalActivity(
            bundle,
            actorName,
            `Deleted expense "${existing.title}"`
          )
        : bundle.activities,
    };
  });
}
