import type {
  ExpenseCategory,
  ExpenseWithSplits,
  TripMember,
} from './types';

export interface MemberEligibility {
  member: TripMember;
  eligible: boolean;
  reason?: string;
}

export interface MemberBalanceSummary {
  memberId: string;
  displayName: string;
  paidMinor: number;
  consumedMinor: number;
  netMinor: number;
}

export interface Settlement {
  fromMemberId: string;
  toMemberId: string;
  amountMinor: number;
}

export interface CategorySummary {
  category: ExpenseCategory;
  totalMinor: number;
  count: number;
}

export interface DailySpendPoint {
  date: string; // YYYY-MM-DD
  totalMinor: number;
  count: number;
}

export interface TripAnalytics {
  totalMinor: number;
  expenseCount: number;
  perPersonAverageMinor: number;
  balances: MemberBalanceSummary[];
  settlements: Settlement[];
  naiveEdgeCount: number;
  transactionsSaved: number;
  byCategory: CategorySummary[];
  byDay: DailySpendPoint[];
}

/**
 * Parses a decimal currency input string or number into integer minor units (paise/cents)
 * using string splitting to avoid IEEE-754 floating-point drift.
 */
export function toMinorUnits(input: string | number): number {
  const raw = typeof input === 'number' ? input.toFixed(2) : input.trim();
  if (!raw) return 0;

  const cleaned = raw.replace(/,/g, '');
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) {
    throw new Error(`Invalid monetary amount: "${input}"`);
  }

  const isNegative = cleaned.startsWith('-');
  const unsigned = isNegative ? cleaned.slice(1) : cleaned;
  const [wholePart, fracPart = ''] = unsigned.split('.');
  const paddedFrac = (fracPart + '00').slice(0, 2);

  // Check if third decimal digit exists and rounds half-up
  let carry = 0;
  if (fracPart.length > 2 && Number(fracPart[2]) >= 5) {
    carry = 1;
  }

  const minor = Number(wholePart) * 100 + Number(paddedFrac) + carry;
  return isNegative ? -minor : minor;
}

export function fromMinorUnits(minor: number): number {
  return minor / 100;
}

/**
 * Determines whether a member is eligible for an expense at `expenseDate`.
 * - Fixed costs (e.g. upfront hotel bookings) default to active members so Admin can choose anyone.
 * - Normal expenses include only members whose [joined_at, left_at] window covers `expenseDate`.
 */
export function getMemberEligibility(
  member: TripMember,
  expenseDateInput: Date | string,
  isFixedCost: boolean
): MemberEligibility {
  if (isFixedCost) {
    if (!member.is_active && member.left_at) {
      return {
        member,
        eligible: false,
        reason: 'Left trip',
      };
    }
    return { member, eligible: true };
  }

  const expenseDate =
    typeof expenseDateInput === 'string'
      ? new Date(expenseDateInput)
      : expenseDateInput;
  const joinedAt = new Date(member.joined_at);
  const leftAt = member.left_at ? new Date(member.left_at) : null;

  if (expenseDate.getTime() < joinedAt.getTime()) {
    return {
      member,
      eligible: false,
      reason: `Joined ${formatShortDate(joinedAt)}`,
    };
  }

  if (leftAt && expenseDate.getTime() > leftAt.getTime()) {
    return {
      member,
      eligible: false,
      reason: `Left ${formatShortDate(leftAt)}`,
    };
  }

  return { member, eligible: true };
}

export function getEligibleMembers(
  members: TripMember[],
  expenseDate: Date | string,
  isFixedCost: boolean
): TripMember[] {
  return members.filter(
    (m) => getMemberEligibility(m, expenseDate, isFixedCost).eligible
  );
}

/**
 * Deterministic equal split in integer minor units.
 * Guarantees sum(shares) === amountMinor by distributing remainder units
 * to members in sorted memberId order.
 */
export function calculateEqualSplit(
  amountMinor: number,
  memberIds: string[]
): Record<string, number> {
  if (!Number.isInteger(amountMinor) || amountMinor <= 0) {
    throw new Error('Expense amount must be a positive integer in minor units');
  }
  const uniqueIds = Array.from(new Set(memberIds));
  if (uniqueIds.length === 0) {
    throw new Error('At least one participant is required');
  }

  const sortedIds = [...uniqueIds].sort();
  const baseShare = Math.floor(amountMinor / sortedIds.length);
  const remainder = amountMinor % sortedIds.length;

  const result: Record<string, number> = {};
  sortedIds.forEach((id, index) => {
    result[id] = baseShare + (index < remainder ? 1 : 0);
  });

  return result;
}

/**
 * Validates that an exact split maps non-negative integers that sum to amountMinor.
 */
export function validateExactSplit(
  amountMinor: number,
  shares: Record<string, number>
): { valid: boolean; sumMinor: number; remainingMinor: number; error?: string } {
  if (!Number.isInteger(amountMinor) || amountMinor <= 0) {
    return {
      valid: false,
      sumMinor: 0,
      remainingMinor: amountMinor,
      error: 'Total amount must be greater than zero',
    };
  }

  let sumMinor = 0;
  for (const [memberId, share] of Object.entries(shares)) {
    if (!Number.isInteger(share) || share < 0) {
      return {
        valid: false,
        sumMinor,
        remainingMinor: amountMinor - sumMinor,
        error: `Invalid share for member ${memberId}`,
      };
    }
    sumMinor += share;
  }

  const remainingMinor = amountMinor - sumMinor;
  if (remainingMinor !== 0) {
    return {
      valid: false,
      sumMinor,
      remainingMinor,
      error:
        remainingMinor > 0
          ? 'Allocated shares are less than the expense total'
          : 'Allocated shares exceed the expense total',
    };
  }

  return { valid: true, sumMinor, remainingMinor: 0 };
}

/**
 * Computes paid, consumed, and net balance per member across all expenses.
 * Self-payment is automatically netted out because totalPaid includes the full expense
 * and totalConsumed includes the payer's own share.
 */
export function calculateMemberBalances(
  members: TripMember[],
  expenses: ExpenseWithSplits[]
): MemberBalanceSummary[] {
  const paidMap = new Map<string, number>();
  const consumedMap = new Map<string, number>();

  for (const member of members) {
    paidMap.set(member.id, 0);
    consumedMap.set(member.id, 0);
  }

  for (const expense of expenses) {
    paidMap.set(
      expense.paid_by_member_id,
      (paidMap.get(expense.paid_by_member_id) ?? 0) + expense.amount_minor
    );

    for (const split of expense.splits) {
      consumedMap.set(
        split.member_id,
        (consumedMap.get(split.member_id) ?? 0) + split.share_minor
      );
    }
  }

  return members.map((member) => {
    const paidMinor = paidMap.get(member.id) ?? 0;
    const consumedMinor = consumedMap.get(member.id) ?? 0;
    return {
      memberId: member.id,
      displayName: member.display_name,
      paidMinor,
      consumedMinor,
      netMinor: paidMinor - consumedMinor,
    };
  });
}

export function calculateNetBalancesMap(
  members: TripMember[],
  expenses: ExpenseWithSplits[]
): Record<string, number> {
  const summaries = calculateMemberBalances(members, expenses);
  const result: Record<string, number> = {};
  for (const s of summaries) {
    result[s.memberId] = s.netMinor;
  }
  return result;
}

/**
 * Greedy minimum-cash-flow debt simplification.
 * Eliminates circular debts (A->B->C->A) and produces at most N-1 transfers.
 */
export function simplifyDebts(
  netBalances: Record<string, number>
): Settlement[] {
  const debtors: { id: string; amount: number }[] = [];
  const creditors: { id: string; amount: number }[] = [];

  for (const [id, balance] of Object.entries(netBalances)) {
    if (balance < 0) debtors.push({ id, amount: -balance });
    else if (balance > 0) creditors.push({ id, amount: balance });
  }

  // Sort descending by amount, then deterministically by id for stable output
  debtors.sort((a, b) => b.amount - a.amount || a.id.localeCompare(b.id));
  creditors.sort((a, b) => b.amount - a.amount || a.id.localeCompare(b.id));

  const settlements: Settlement[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const settleAmount = Math.min(debtors[i].amount, creditors[j].amount);
    if (settleAmount > 0) {
      settlements.push({
        fromMemberId: debtors[i].id,
        toMemberId: creditors[j].id,
        amountMinor: settleAmount,
      });
    }
    debtors[i].amount -= settleAmount;
    creditors[j].amount -= settleAmount;

    if (debtors[i].amount === 0) i++;
    if (creditors[j].amount === 0) j++;
  }

  return settlements;
}

/**
 * Counts unique directed pairwise debts before simplification (excluding self-splits)
 * so the UI can clearly quantify transactions saved by debt simplification.
 */
export function countNaiveDebtEdges(expenses: ExpenseWithSplits[]): number {
  const edges = new Set<string>();
  for (const expense of expenses) {
    for (const split of expense.splits) {
      if (split.share_minor > 0 && split.member_id !== expense.paid_by_member_id) {
        edges.add(`${split.member_id}->${expense.paid_by_member_id}`);
      }
    }
  }
  return edges.size;
}

export function computeTripAnalytics(
  members: TripMember[],
  expenses: ExpenseWithSplits[]
): TripAnalytics {
  const totalMinor = expenses.reduce((sum, e) => sum + e.amount_minor, 0);
  const expenseCount = expenses.length;
  const activeCount = Math.max(1, members.length);
  const perPersonAverageMinor = Math.round(totalMinor / activeCount);

  const balances = calculateMemberBalances(members, expenses);
  const netMap: Record<string, number> = {};
  for (const b of balances) {
    netMap[b.memberId] = b.netMinor;
  }

  const settlements = simplifyDebts(netMap);
  const naiveEdgeCount = countNaiveDebtEdges(expenses);
  const transactionsSaved = Math.max(0, naiveEdgeCount - settlements.length);

  const categoryTotals = new Map<ExpenseCategory, { total: number; count: number }>();
  const dayTotals = new Map<string, { total: number; count: number }>();

  for (const expense of expenses) {
    const cat = categoryTotals.get(expense.category) ?? { total: 0, count: 0 };
    cat.total += expense.amount_minor;
    cat.count += 1;
    categoryTotals.set(expense.category, cat);

    const dayKey = expense.expense_date.slice(0, 10);
    const day = dayTotals.get(dayKey) ?? { total: 0, count: 0 };
    day.total += expense.amount_minor;
    day.count += 1;
    dayTotals.set(dayKey, day);
  }

  const byCategory: CategorySummary[] = Array.from(categoryTotals.entries())
    .map(([category, val]) => ({
      category,
      totalMinor: val.total,
      count: val.count,
    }))
    .sort((a, b) => b.totalMinor - a.totalMinor);

  const byDay: DailySpendPoint[] = Array.from(dayTotals.entries())
    .map(([date, val]) => ({
      date,
      totalMinor: val.total,
      count: val.count,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return {
    totalMinor,
    expenseCount,
    perPersonAverageMinor,
    balances,
    settlements,
    naiveEdgeCount,
    transactionsSaved,
    byCategory,
    byDay,
  };
}

function formatShortDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}
