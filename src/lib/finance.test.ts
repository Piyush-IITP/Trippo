import { describe, expect, it } from 'vitest';
import {
  calculateEqualSplit,
  calculateMemberBalances,
  calculateNetBalancesMap,
  computeTripAnalytics,
  getEligibleMembers,
  getMemberEligibility,
  simplifyDebts,
  toMinorUnits,
  validateExactSplit,
} from './finance';
import { parseExpenseDeterministic } from './nl-parser';
import type { ExpenseWithSplits, TripMember } from './types';

function makeMember(overrides: Partial<TripMember> & { id: string; display_name: string }): TripMember {
  return {
    trip_id: 'trip-1',
    user_id: null,
    email: null,
    upi_id: null,
    role: 'member',
    joined_at: '2026-03-01T08:00:00.000Z',
    left_at: null,
    is_active: true,
    ...overrides,
  };
}

describe('toMinorUnits', () => {
  it('converts decimal strings cleanly without float drift', () => {
    expect(toMinorUnits('19.99')).toBe(1999);
    expect(toMinorUnits('2,400.50')).toBe(240050);
    expect(toMinorUnits('100')).toBe(10000);
    expect(toMinorUnits(33.34)).toBe(3334);
  });
});

describe('calculateEqualSplit', () => {
  it('splits 100 INR (10000 paise) across 3 members with exact sum invariant', () => {
    const shares = calculateEqualSplit(10000, ['c', 'a', 'b']);
    expect(shares).toEqual({ a: 3334, b: 3333, c: 3333 });
    const sum = Object.values(shares).reduce((acc, v) => acc + v, 0);
    expect(sum).toBe(10000);
  });

  it('splits 1000 INR (100000 paise) across 7 members with zero remainder lost', () => {
    const ids = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7'];
    const shares = calculateEqualSplit(100000, ids);
    const sum = Object.values(shares).reduce((acc, v) => acc + v, 0);
    expect(sum).toBe(100000);
    // 100000 / 7 = 14285 remainder 5
    const values = Object.values(shares);
    expect(values.filter((v) => v === 14286)).toHaveLength(5);
    expect(values.filter((v) => v === 14285)).toHaveLength(2);
  });
});

describe('validateExactSplit', () => {
  it('rejects mismatched exact shares and accepts exact match', () => {
    expect(validateExactSplit(50000, { a: 20000, b: 25000 }).valid).toBe(false);
    expect(validateExactSplit(50000, { a: 20000, b: 25000 }).remainingMinor).toBe(5000);
    expect(validateExactSplit(50000, { a: 20000, b: 30000 }).valid).toBe(true);
  });
});

describe('Late joiner & early leaver eligibility', () => {
  const aman = makeMember({ id: 'aman', display_name: 'Aman', role: 'admin', joined_at: '2026-03-01T08:00:00.000Z' });
  const riya = makeMember({ id: 'riya', display_name: 'Riya', joined_at: '2026-03-01T08:00:00.000Z' });
  const karan = makeMember({
    id: 'karan',
    display_name: 'Karan',
    joined_at: '2026-03-01T08:00:00.000Z',
    left_at: '2026-03-03T18:00:00.000Z',
    is_active: false,
  });
  const neha = makeMember({
    id: 'neha',
    display_name: 'Neha',
    joined_at: '2026-03-04T09:00:00.000Z',
  });

  it('excludes late joiner (Neha) from Day 2 expenses', () => {
    const eligible = getEligibleMembers([aman, riya, karan, neha], '2026-03-02T20:00:00.000Z', false);
    expect(eligible.map((m) => m.id)).toEqual(['aman', 'riya', 'karan']);

    const nehaStatus = getMemberEligibility(neha, '2026-03-02T20:00:00.000Z', false);
    expect(nehaStatus.eligible).toBe(false);
    expect(nehaStatus.reason).toContain('Joined');
  });

  it('excludes early leaver (Karan) from Day 4 expenses while including late joiner (Neha)', () => {
    const eligible = getEligibleMembers([aman, riya, karan, neha], '2026-03-04T15:00:00.000Z', false);
    expect(eligible.map((m) => m.id)).toEqual(['aman', 'riya', 'neha']);

    const karanStatus = getMemberEligibility(karan, '2026-03-04T15:00:00.000Z', false);
    expect(karanStatus.eligible).toBe(false);
    expect(karanStatus.reason).toContain('Left');
  });

  it('defaults fixed costs to active members regardless of expense timestamp', () => {
    const eligible = getEligibleMembers([aman, riya, karan, neha], '2026-02-25T10:00:00.000Z', true);
    expect(eligible.map((m) => m.id)).toEqual(['aman', 'riya', 'neha']);
  });
});

describe('Net balances, subset splits, payer in split, and debt simplification', () => {
  const aman = makeMember({ id: 'aman', display_name: 'Aman', role: 'admin' });
  const riya = makeMember({ id: 'riya', display_name: 'Riya' });
  const karan = makeMember({ id: 'karan', display_name: 'Karan' });
  const neha = makeMember({ id: 'neha', display_name: 'Neha', joined_at: '2026-03-04T09:00:00.000Z' });

  it('nets out payer share when payer is included in split (Aman pays ₹300 for 3 people)', () => {
    const shares = calculateEqualSplit(30000, ['aman', 'riya', 'karan']);
    const expense: ExpenseWithSplits = {
      id: 'exp-1',
      trip_id: 'trip-1',
      title: 'Cab',
      amount_minor: 30000,
      category: 'transport',
      expense_date: '2026-03-01T12:00:00.000Z',
      paid_by_member_id: 'aman',
      split_type: 'equal',
      is_fixed_cost: false,
      override_ineligible: false,
      created_by_member_id: 'aman',
      created_at: '2026-03-01T12:00:00.000Z',
      updated_at: '2026-03-01T12:00:00.000Z',
      splits: Object.entries(shares).map(([member_id, share_minor]) => ({
        id: `sp-${member_id}`,
        expense_id: 'exp-1',
        member_id,
        share_minor,
      })),
    };

    const net = calculateNetBalancesMap([aman, riya, karan], [expense]);
    expect(net).toEqual({
      aman: 20000, // +₹200, NOT +₹300
      riya: -10000,
      karan: -10000,
    });
  });

  it('keeps non-participating members untouched on partial subset splits', () => {
    const shares = calculateEqualSplit(100000, ['aman', 'riya']);
    const expense: ExpenseWithSplits = {
      id: 'exp-2',
      trip_id: 'trip-1',
      title: 'Fort Tickets',
      amount_minor: 100000,
      category: 'activities',
      expense_date: '2026-03-02T10:00:00.000Z',
      paid_by_member_id: 'aman',
      split_type: 'equal',
      is_fixed_cost: false,
      override_ineligible: false,
      created_by_member_id: 'aman',
      created_at: '2026-03-02T10:00:00.000Z',
      updated_at: '2026-03-02T10:00:00.000Z',
      splits: Object.entries(shares).map(([member_id, share_minor]) => ({
        id: `sp-${member_id}`,
        expense_id: 'exp-2',
        member_id,
        share_minor,
      })),
    };

    const balances = calculateMemberBalances([aman, riya, karan, neha], [expense]);
    expect(balances.find((b) => b.memberId === 'karan')?.netMinor).toBe(0);
    expect(balances.find((b) => b.memberId === 'neha')?.netMinor).toBe(0);
    expect(balances.find((b) => b.memberId === 'aman')?.netMinor).toBe(50000);
    expect(balances.find((b) => b.memberId === 'riya')?.netMinor).toBe(-50000);
  });

  it('resolves circular debts (A->B->C->A) to zero settlement transactions', () => {
    // A paid 100 for B, B paid 100 for C, C paid 100 for A
    const expenses: ExpenseWithSplits[] = [
      {
        id: 'e1',
        trip_id: 'trip-1',
        title: 'Coffee A->B',
        amount_minor: 10000,
        category: 'food',
        expense_date: '2026-03-01T10:00:00.000Z',
        paid_by_member_id: 'aman',
        split_type: 'exact',
        is_fixed_cost: false,
        override_ineligible: false,
        created_by_member_id: 'aman',
        created_at: '2026-03-01T10:00:00.000Z',
        updated_at: '2026-03-01T10:00:00.000Z',
        splits: [{ id: 's1', expense_id: 'e1', member_id: 'riya', share_minor: 10000 }],
      },
      {
        id: 'e2',
        trip_id: 'trip-1',
        title: 'Coffee B->C',
        amount_minor: 10000,
        category: 'food',
        expense_date: '2026-03-01T12:00:00.000Z',
        paid_by_member_id: 'riya',
        split_type: 'exact',
        is_fixed_cost: false,
        override_ineligible: false,
        created_by_member_id: 'riya',
        created_at: '2026-03-01T12:00:00.000Z',
        updated_at: '2026-03-01T12:00:00.000Z',
        splits: [{ id: 's2', expense_id: 'e2', member_id: 'karan', share_minor: 10000 }],
      },
      {
        id: 'e3',
        trip_id: 'trip-1',
        title: 'Coffee C->A',
        amount_minor: 10000,
        category: 'food',
        expense_date: '2026-03-01T15:00:00.000Z',
        paid_by_member_id: 'karan',
        split_type: 'exact',
        is_fixed_cost: false,
        override_ineligible: false,
        created_by_member_id: 'karan',
        created_at: '2026-03-01T15:00:00.000Z',
        updated_at: '2026-03-01T15:00:00.000Z',
        splits: [{ id: 's3', expense_id: 'e3', member_id: 'aman', share_minor: 10000 }],
      },
    ];

    const analytics = computeTripAnalytics([aman, riya, karan], expenses);
    expect(analytics.settlements).toEqual([]);
    expect(analytics.naiveEdgeCount).toBe(3);
    expect(analytics.transactionsSaved).toBe(3);
  });

  it('minimizes multi-party Rajasthan trip debts into optimal settlements', () => {
    const netBalances = {
      aman: 570000, // owed ₹5,700
      riya: -170000, // owes ₹1,700
      karan: -290000, // owes ₹2,900
      neha: -110000, // owes ₹1,100
    };
    const settlements = simplifyDebts(netBalances);
    expect(settlements).toHaveLength(3);
    const totalSettled = settlements.reduce((s, item) => s + item.amountMinor, 0);
    expect(totalSettled).toBe(570000);
    expect(settlements.every((s) => s.toMemberId === 'aman')).toBe(true);
  });
});

describe('parseExpenseDeterministic', () => {
  const members = [
    makeMember({ id: 'm1', display_name: 'Aman' }),
    makeMember({ id: 'm2', display_name: 'Riya' }),
    makeMember({ id: 'm3', display_name: 'Karan' }),
  ];

  it('parses natural language expenses cleanly', () => {
    const parsed = parseExpenseDeterministic(
      'Riya paid 2400 for Jaipur dinner split equally',
      members
    );
    expect(parsed.paidByMemberId).toBe('m2');
    expect(parsed.amountMinor).toBe(240000);
    expect(parsed.category).toBe('food');
    expect(parsed.title).toBe('Jaipur dinner');
    expect(parsed.splitType).toBe('equal');
  });

  it('parses fixed cost and subset participants', () => {
    const parsed = parseExpenseDeterministic(
      'Aman paid 9000 for Jaipur hotel fixed cost between Aman and Karan',
      members
    );
    expect(parsed.paidByMemberId).toBe('m1');
    expect(parsed.amountMinor).toBe(900000);
    expect(parsed.category).toBe('stay');
    expect(parsed.isFixedCost).toBe(true);
    expect(parsed.participantIds).toEqual(['m1', 'm3']);
  });
});
