import type { ExpenseCategory, ExpenseWithSplits, TripMember } from './types';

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

/** Converts integer minor units (paise/cents) back to floating currency units for display. */
export function fromMinorUnits(minor: number): number {
  return minor / 100;
}

/** Default IANA timezone used when a trip omits an explicit timezone. */
export const DEFAULT_TRIP_TIMEZONE = 'Asia/Kolkata';

/** Computes a YYYY-MM-DD calendar day key in the trip's timezone for fair day-level split rules. */
export function dayKey(
  d: Date | string,
  tz: string = DEFAULT_TRIP_TIMEZONE
): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: tz || DEFAULT_TRIP_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(d));
  } catch {
    return new Date(d).toISOString().slice(0, 10);
  }
}

/** Returns true if a member is active on the expense calendar day (inclusive leave day). */
export function isPresentOnDay(
  member: TripMember,
  expenseDateInput: Date | string,
  tz: string = DEFAULT_TRIP_TIMEZONE
): boolean {
  const expDay = dayKey(expenseDateInput, tz);
  const joinDay = dayKey(member.joined_at, tz);
  if (expDay < joinDay) return false;
  // Leave day is inclusive: someone leaving on Day 3 still shares Day 3 costs.
  if (member.left_at && expDay > dayKey(member.left_at, tz)) return false;
  return true;
}

/**
 * Determines whether a member is eligible for an expense at `expenseDate` (day-level in trip timezone).
 * - Fixed costs (e.g. upfront hotel bookings) default to active members so Admin can choose anyone.
 * - Normal expenses include only members whose [joined_at, left_at] day range covers `expenseDate`.
 */
export function getMemberEligibility(
  member: TripMember,
  expenseDateInput: Date | string,
  isFixedCost: boolean,
  tz: string = DEFAULT_TRIP_TIMEZONE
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

  const expDay = dayKey(expenseDateInput, tz);
  const joinDay = dayKey(member.joined_at, tz);
  const leftDay = member.left_at ? dayKey(member.left_at, tz) : null;

  if (expDay < joinDay) {
    return {
      member,
      eligible: false,
      reason: `Joined ${formatShortDate(new Date(member.joined_at), tz)}`,
    };
  }

  if (leftDay && expDay > leftDay) {
    return {
      member,
      eligible: false,
      reason: `Left ${formatShortDate(new Date(member.left_at as string), tz)}`,
    };
  }

  return { member, eligible: true };
}

export function getEligibleMembers(
  members: TripMember[],
  expenseDate: Date | string,
  isFixedCost: boolean,
  tz: string = DEFAULT_TRIP_TIMEZONE
): TripMember[] {
  return members.filter(
    (m) => getMemberEligibility(m, expenseDate, isFixedCost, tz).eligible
  );
}

function orderIdsForRemainder(ids: string[], payerMemberId?: string): string[] {
  const sorted = [...ids].sort((a, b) => a.localeCompare(b));
  if (payerMemberId && sorted.includes(payerMemberId)) {
    return [payerMemberId, ...sorted.filter((id) => id !== payerMemberId)];
  }
  return sorted;
}

/**
 * Deterministic equal split in integer minor units.
 * Guarantees sum(shares) === amountMinor; distributes leftover minor units
 * to payer first (when provided) then sorted member IDs.
 */
export function calculateEqualSplit(
  amountMinor: number,
  memberIds: string[],
  payerMemberId?: string
): Record<string, number> {
  if (!Number.isInteger(amountMinor) || amountMinor <= 0) {
    throw new Error('Expense amount must be a positive integer in minor units');
  }
  const uniqueIds = Array.from(new Set(memberIds));
  if (uniqueIds.length === 0) {
    throw new Error('At least one participant is required');
  }

  const orderedIds = orderIdsForRemainder(uniqueIds, payerMemberId);
  const baseShare = Math.floor(amountMinor / orderedIds.length);
  const remainder = amountMinor % orderedIds.length;

  const result: Record<string, number> = {};
  orderedIds.forEach((id, index) => {
    result[id] = baseShare + (index < remainder ? 1 : 0);
  });

  return result;
}

function calculateWeightedSplit(
  amountMinor: number,
  weights: Record<string, number>,
  payerMemberId?: string
): Record<string, number> {
  if (!Number.isInteger(amountMinor) || amountMinor <= 0) {
    throw new Error('Expense amount must be a positive integer in minor units');
  }
  const entries = Object.entries(weights).filter(
    ([, w]) => Number.isFinite(w) && w > 0
  );
  if (entries.length === 0) {
    throw new Error('At least one positive weight or share is required');
  }

  const totalWeight = entries.reduce((sum, [, w]) => sum + w, 0);
  const result: Record<string, number> = {};
  let assigned = 0;

  for (const [id, weight] of entries) {
    const base = Math.floor((amountMinor * weight) / totalWeight);
    result[id] = base;
    assigned += base;
  }

  const leftover = amountMinor - assigned;
  if (leftover > 0) {
    const orderedIds = orderIdsForRemainder(
      entries.map(([id]) => id),
      payerMemberId
    );
    for (let i = 0; i < leftover; i++) {
      const targetId = orderedIds[i % orderedIds.length];
      result[targetId] = (result[targetId] ?? 0) + 1;
    }
  }

  return result;
}

export function calculateSharesSplit(
  amountMinor: number,
  shares: Record<string, number>,
  payerMemberId?: string
): Record<string, number> {
  return calculateWeightedSplit(amountMinor, shares, payerMemberId);
}

export function calculatePercentSplit(
  amountMinor: number,
  percents: Record<string, number>,
  payerMemberId?: string
): Record<string, number> {
  const totalPercent = Object.values(percents).reduce((acc, p) => acc + p, 0);
  if (Math.abs(totalPercent - 100) > 1e-6) {
    throw new Error('Percentages must sum to exactly 100%');
  }
  return calculateWeightedSplit(amountMinor, percents, payerMemberId);
}

/**
 * Validates that an exact split maps non-negative integers that sum to amountMinor.
 */
export function validateExactSplit(
  amountMinor: number,
  shares: Record<string, number>
): {
  valid: boolean;
  sumMinor: number;
  remainingMinor: number;
  error?: string;
} {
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
 * Provably minimal debt settlement (minimum number of transfers).
 * Maximizes disjoint zero-sum subsets via bitmask DP for up to 14 non-zero members
 * (min transfers = N - maxZeroSumGroups), falling back to greedy simplifyDebts for larger groups.
 */
export function optimalSettlement(
  netBalances: Record<string, number>
): Settlement[] {
  const ids = Object.keys(netBalances)
    .filter((id) => netBalances[id] !== 0)
    .sort((a, b) => a.localeCompare(b));
  const n = ids.length;
  if (n === 0) return [];
  if (n > 14) return simplifyDebts(netBalances);

  const maskCount = 1 << n;
  const full = maskCount - 1;
  const sum = new Array<number>(maskCount).fill(0);

  for (let m = 1; m <= full; m++) {
    const lowBitIdx = 31 - Math.clz32(m & -m);
    sum[m] = sum[m & (m - 1)] + netBalances[ids[lowBitIdx]];
  }

  if (sum[full] !== 0) {
    throw new Error('Balances do not sum to zero');
  }

  const dp = new Array<number>(maskCount).fill(-1);
  const pick = new Array<number>(maskCount).fill(0);
  dp[0] = 0;

  for (let m = 1; m <= full; m++) {
    if (sum[m] !== 0) continue;
    const lowBit = m & -m;
    for (let s = m; s > 0; s = (s - 1) & m) {
      if ((s & lowBit) === 0 || sum[s] !== 0) continue;
      const rest = m ^ s;
      if (dp[rest] >= 0 && dp[rest] + 1 > dp[m]) {
        dp[m] = dp[rest] + 1;
        pick[m] = s;
      }
    }
  }

  const result: Settlement[] = [];
  let cursor = full;
  while (cursor > 0) {
    const subset = pick[cursor] || cursor;
    const group: Record<string, number> = {};
    for (let i = 0; i < n; i++) {
      if ((subset & (1 << i)) !== 0) {
        group[ids[i]] = netBalances[ids[i]];
      }
    }
    result.push(...simplifyDebts(group));
    cursor ^= subset;
  }

  return result;
}

/**
 * Counts unique directed pairwise debts before simplification (excluding self-splits)
 * so the UI can clearly quantify transactions saved by debt simplification.
 */
export function countNaiveDebtEdges(expenses: ExpenseWithSplits[]): number {
  const edges = new Set<string>();
  for (const expense of expenses) {
    for (const split of expense.splits) {
      if (
        split.share_minor > 0 &&
        split.member_id !== expense.paid_by_member_id
      ) {
        edges.add(`${split.member_id}->${expense.paid_by_member_id}`);
      }
    }
  }
  return edges.size;
}

/** Title prefix identifying recorded direct settlement transfers excluded from trip spend totals. */
export const SETTLEMENT_TITLE_PREFIX = '[Settlement] ';

/** Returns true if an expense entry records a settlement payout rather than actual spending. */
export function isSettlementExpense(expense: { title: string }): boolean {
  return expense.title.startsWith(SETTLEMENT_TITLE_PREFIX);
}

/** Computes aggregate totals, category breakdown, daily spend progression, net balances, and minimal transfers. */
export function computeTripAnalytics(
  members: TripMember[],
  expenses: ExpenseWithSplits[]
): TripAnalytics {
  const spendingExpenses = expenses.filter((e) => !isSettlementExpense(e));
  const totalMinor = spendingExpenses.reduce(
    (sum, e) => sum + e.amount_minor,
    0
  );
  const expenseCount = spendingExpenses.length;
  const activeCount = Math.max(1, members.length);
  const perPersonAverageMinor = Math.round(totalMinor / activeCount);

  const balances = calculateMemberBalances(members, expenses);
  const netMap: Record<string, number> = {};
  for (const b of balances) {
    netMap[b.memberId] = b.netMinor;
  }

  const settlements = optimalSettlement(netMap);
  const naiveEdgeCount = countNaiveDebtEdges(spendingExpenses);
  const transactionsSaved = Math.max(0, naiveEdgeCount - settlements.length);

  const categoryTotals = new Map<
    ExpenseCategory,
    { total: number; count: number }
  >();
  const dayTotals = new Map<string, { total: number; count: number }>();

  for (const expense of spendingExpenses) {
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

function formatShortDate(
  date: Date,
  tz: string = DEFAULT_TRIP_TIMEZONE
): string {
  try {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: tz,
    });
  } catch {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    });
  }
}

export interface BalanceExplanationItem {
  expenseId: string;
  title: string;
  expenseDate: string;
  totalAmountMinor: number;
  paidMinor: number;
  shareMinor: number;
  netEffectMinor: number;
  status:
    | 'involved'
    | 'excluded_before_join'
    | 'excluded_after_left'
    | 'admin_override'
    | 'settlement'
    | 'not_included';
  note: string;
}

export interface BalanceExplanation {
  member: TripMember;
  totalPaidMinor: number;
  totalConsumedMinor: number;
  netMinor: number;
  items: BalanceExplanationItem[];
  excludedBeforeJoinCount: number;
  excludedAfterLeftCount: number;
  adminOverrideCount: number;
}

/** Generates an itemized breakdown explaining how each expense impacts a member's net balance. */
export function explainBalance(
  memberId: string,
  expenses: ExpenseWithSplits[],
  members: TripMember[],
  tz: string = DEFAULT_TRIP_TIMEZONE
): BalanceExplanation | null {
  const member = members.find((m) => m.id === memberId);
  if (!member) return null;

  const joinDay = dayKey(member.joined_at, tz);
  const leftDay = member.left_at ? dayKey(member.left_at, tz) : null;

  let totalPaidMinor = 0;
  let totalConsumedMinor = 0;
  let excludedBeforeJoinCount = 0;
  let excludedAfterLeftCount = 0;
  let adminOverrideCount = 0;

  const sortedExpenses = [...expenses].sort((a, b) =>
    b.expense_date.localeCompare(a.expense_date)
  );

  const items: BalanceExplanationItem[] = sortedExpenses.map((exp) => {
    const paidMinor = exp.paid_by_member_id === memberId ? exp.amount_minor : 0;
    const shareMinor =
      exp.splits.find((s) => s.member_id === memberId)?.share_minor ?? 0;

    totalPaidMinor += paidMinor;
    totalConsumedMinor += shareMinor;
    const netEffectMinor = paidMinor - shareMinor;

    if (isSettlementExpense(exp)) {
      return {
        expenseId: exp.id,
        title: exp.title,
        expenseDate: exp.expense_date,
        totalAmountMinor: exp.amount_minor,
        paidMinor,
        shareMinor,
        netEffectMinor,
        status: paidMinor > 0 || shareMinor > 0 ? 'settlement' : 'not_included',
        note:
          paidMinor > 0
            ? 'Direct settlement payment you sent'
            : shareMinor > 0
              ? 'Direct settlement payment received'
              : 'Settlement between other companions',
      };
    }

    const expDay = dayKey(exp.expense_date, tz);
    const beforeJoin = !exp.is_fixed_cost && expDay < joinDay;
    const afterLeft =
      !exp.is_fixed_cost && Boolean(leftDay && expDay > leftDay);

    if (
      shareMinor > 0 &&
      (beforeJoin || afterLeft || exp.override_ineligible)
    ) {
      adminOverrideCount += 1;
      return {
        expenseId: exp.id,
        title: exp.title,
        expenseDate: exp.expense_date,
        totalAmountMinor: exp.amount_minor,
        paidMinor,
        shareMinor,
        netEffectMinor,
        status: 'admin_override',
        note: 'Included via Admin override or explicit share allocation',
      };
    }

    if (shareMinor === 0 && paidMinor === 0) {
      if (beforeJoin) {
        excludedBeforeJoinCount += 1;
        return {
          expenseId: exp.id,
          title: exp.title,
          expenseDate: exp.expense_date,
          totalAmountMinor: exp.amount_minor,
          paidMinor: 0,
          shareMinor: 0,
          netEffectMinor: 0,
          status: 'excluded_before_join',
          note: `Auto-excluded (joined on ${formatShortDate(
            new Date(member.joined_at),
            tz
          )})`,
        };
      }
      if (afterLeft) {
        excludedAfterLeftCount += 1;
        return {
          expenseId: exp.id,
          title: exp.title,
          expenseDate: exp.expense_date,
          totalAmountMinor: exp.amount_minor,
          paidMinor: 0,
          shareMinor: 0,
          netEffectMinor: 0,
          status: 'excluded_after_left',
          note: `Auto-excluded (left on ${formatShortDate(
            new Date(member.left_at as string),
            tz
          )})`,
        };
      }
      return {
        expenseId: exp.id,
        title: exp.title,
        expenseDate: exp.expense_date,
        totalAmountMinor: exp.amount_minor,
        paidMinor: 0,
        shareMinor: 0,
        netEffectMinor: 0,
        status: 'not_included',
        note: 'Subset expense excluding this member',
      };
    }

    return {
      expenseId: exp.id,
      title: exp.title,
      expenseDate: exp.expense_date,
      totalAmountMinor: exp.amount_minor,
      paidMinor,
      shareMinor,
      netEffectMinor,
      status: 'involved',
      note: exp.is_fixed_cost
        ? 'Shared upfront / fixed trip cost'
        : 'Shared expense',
    };
  });

  return {
    member,
    totalPaidMinor,
    totalConsumedMinor,
    netMinor: totalPaidMinor - totalConsumedMinor,
    items,
    excludedBeforeJoinCount,
    excludedAfterLeftCount,
    adminOverrideCount,
  };
}
