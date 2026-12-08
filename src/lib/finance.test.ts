import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  calculateEqualSplit,
  calculateMemberBalances,
  calculateNetBalancesMap,
  calculatePercentSplit,
  calculateSharesSplit,
  computeTripAnalytics,
  dayKey,
  explainBalance,
  getEligibleMembers,
  getMemberEligibility,
  isPresentOnDay,
  optimalSettlement,
  simplifyDebts,
  toMinorUnits,
  validateExactSplit,
} from './finance';
import { createRajasthanDemoBundle } from './demo-data';
import { parseExpenseDeterministic } from './nl-parser';
import type { ExpenseWithSplits, TripMember } from './types';

function makeMember(
  overrides: Partial<TripMember> & { id: string; display_name: string }
): TripMember {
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
    expect(
      validateExactSplit(50000, { a: 20000, b: 25000 }).remainingMinor
    ).toBe(5000);
    expect(validateExactSplit(50000, { a: 20000, b: 30000 }).valid).toBe(true);
  });
});

describe('Late joiner & early leaver eligibility', () => {
  const aman = makeMember({
    id: 'aman',
    display_name: 'Aman',
    role: 'admin',
    joined_at: '2026-03-01T08:00:00.000Z',
  });
  const riya = makeMember({
    id: 'riya',
    display_name: 'Riya',
    joined_at: '2026-03-01T08:00:00.000Z',
  });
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
    const eligible = getEligibleMembers(
      [aman, riya, karan, neha],
      '2026-03-02T20:00:00.000Z',
      false
    );
    expect(eligible.map((m) => m.id)).toEqual(['aman', 'riya', 'karan']);

    const nehaStatus = getMemberEligibility(
      neha,
      '2026-03-02T20:00:00.000Z',
      false
    );
    expect(nehaStatus.eligible).toBe(false);
    expect(nehaStatus.reason).toContain('Joined');
  });

  it('excludes early leaver (Karan) from Day 4 expenses while including late joiner (Neha)', () => {
    const eligible = getEligibleMembers(
      [aman, riya, karan, neha],
      '2026-03-04T15:00:00.000Z',
      false
    );
    expect(eligible.map((m) => m.id)).toEqual(['aman', 'riya', 'neha']);

    const karanStatus = getMemberEligibility(
      karan,
      '2026-03-04T15:00:00.000Z',
      false
    );
    expect(karanStatus.eligible).toBe(false);
    expect(karanStatus.reason).toContain('Left');
  });

  it('defaults fixed costs to active members regardless of expense timestamp', () => {
    const eligible = getEligibleMembers(
      [aman, riya, karan, neha],
      '2026-02-25T10:00:00.000Z',
      true
    );
    expect(eligible.map((m) => m.id)).toEqual(['aman', 'riya', 'neha']);
  });
});

describe('Net balances, subset splits, payer in split, and debt simplification', () => {
  const aman = makeMember({ id: 'aman', display_name: 'Aman', role: 'admin' });
  const riya = makeMember({ id: 'riya', display_name: 'Riya' });
  const karan = makeMember({ id: 'karan', display_name: 'Karan' });
  const neha = makeMember({
    id: 'neha',
    display_name: 'Neha',
    joined_at: '2026-03-04T09:00:00.000Z',
  });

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

    const balances = calculateMemberBalances(
      [aman, riya, karan, neha],
      [expense]
    );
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
        splits: [
          { id: 's1', expense_id: 'e1', member_id: 'riya', share_minor: 10000 },
        ],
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
        splits: [
          {
            id: 's2',
            expense_id: 'e2',
            member_id: 'karan',
            share_minor: 10000,
          },
        ],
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
        splits: [
          { id: 's3', expense_id: 'e3', member_id: 'aman', share_minor: 10000 },
        ],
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
    const totalSettled = settlements.reduce(
      (s, item) => s + item.amountMinor,
      0
    );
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

describe('createRajasthanDemoBundle integrity', () => {
  const UUID_RE =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  it('produces valid Postgres UUIDs for all splits and balances zero-sum across members', () => {
    const demo = createRajasthanDemoBundle();

    expect(demo.expenses).toHaveLength(5);
    expect(demo.activities.length).toBeGreaterThanOrEqual(8);

    const splitIds = new Set<string>();
    for (const exp of demo.expenses) {
      expect(exp.id).toMatch(UUID_RE);
      expect(exp.splits.length).toBeGreaterThan(0);
      for (const s of exp.splits) {
        expect(s.id).toMatch(UUID_RE);
        expect(splitIds.has(s.id)).toBe(false);
        splitIds.add(s.id);
      }
    }

    const analytics = computeTripAnalytics(demo.members, demo.expenses);
    const netSum = analytics.balances.reduce((acc, b) => acc + b.netMinor, 0);
    expect(netSum).toBe(0);
    expect(analytics.balances.some((b) => b.netMinor < 0)).toBe(true);
    expect(analytics.settlements.length).toBeGreaterThan(0);

    const aman = demo.members.find((m) => m.display_name === 'Aman');
    expect(aman?.upi_id).toBeTruthy();
    expect(aman?.bank_account_number).toBeTruthy();
    expect(aman?.bank_ifsc).toBeTruthy();

    // Simulate marking one bank/UPI settlement paid without inflating trip spend
    const firstTransfer = analytics.settlements[0];
    const settlementRecord: ExpenseWithSplits = {
      id: '99999999-9999-4999-8999-999999999901',
      trip_id: demo.trip.id,
      title: '[Settlement] Karan → Aman (Bank Transfer)',
      amount_minor: firstTransfer.amountMinor,
      category: 'other',
      expense_date: '2026-03-06T10:00:00.000Z',
      paid_by_member_id: firstTransfer.fromMemberId,
      split_type: 'exact',
      is_fixed_cost: false,
      override_ineligible: true,
      created_by_member_id: firstTransfer.fromMemberId,
      created_at: '2026-03-06T10:00:00.000Z',
      updated_at: '2026-03-06T10:00:00.000Z',
      splits: [
        {
          id: '99999999-9999-4999-8999-999999999902',
          expense_id: '99999999-9999-4999-8999-999999999901',
          member_id: firstTransfer.toMemberId,
          share_minor: firstTransfer.amountMinor,
        },
      ],
    };
    const afterSettle = computeTripAnalytics(demo.members, [
      ...demo.expenses,
      settlementRecord,
    ]);
    expect(afterSettle.totalMinor).toBe(analytics.totalMinor);
    expect(afterSettle.expenseCount).toBe(5);
    expect(afterSettle.settlements.length).toBe(
      analytics.settlements.length - 1
    );
  });
});

describe('Extras A1, A7, B2, B8 & randomized property tests', () => {
  it('A1: checks day-level timezone eligibility with inclusive leave day', () => {
    const lateJoiner = makeMember({
      id: 'neha',
      display_name: 'Neha',
      joined_at: '2026-03-04T14:00:00+05:30',
    });
    const earlyLeaver = makeMember({
      id: 'karan',
      display_name: 'Karan',
      joined_at: '2026-03-01T08:00:00+05:30',
      left_at: '2026-03-03T11:00:00+05:30',
      is_active: false,
    });

    // Joined Day 4 14:00 IST + expense Day 4 00:15 IST -> included
    expect(
      isPresentOnDay(lateJoiner, '2026-03-04T00:15:00+05:30', 'Asia/Kolkata')
    ).toBe(true);
    // Day 3 -> excluded
    expect(
      isPresentOnDay(lateJoiner, '2026-03-03T23:45:00+05:30', 'Asia/Kolkata')
    ).toBe(false);

    // Leave day is inclusive: left Day 3 -> still shares Day 3 costs, excluded Day 4
    expect(
      isPresentOnDay(earlyLeaver, '2026-03-03T22:00:00+05:30', 'Asia/Kolkata')
    ).toBe(true);
    expect(
      isPresentOnDay(earlyLeaver, '2026-03-04T08:00:00+05:30', 'Asia/Kolkata')
    ).toBe(false);
    expect(dayKey('2026-03-04T00:15:00+05:30', 'Asia/Kolkata')).toBe(
      '2026-03-04'
    );
  });

  it('A7: finds provably minimal transfers across disjoint zero-sum subsets (beating greedy)', () => {
    // {A:+8, B:+3, C:-8, D:-2, E:-1} has two disjoint zero-sum subsets {A,C} (1 transfer) and {B,D,E} (2 transfers) = 3 total
    // Even trickier where greedy stumbles: {a:+500, b:+400, c:+100, d:-600, e:-400}
    // Greedy sorts creditors [500,400,100] and debtors [600,400] -> 500<-600 (rem -100), 400<-400, ... wait:
    // Greedy: d(-600)->a(+500) leaves d(-100), then e(-400)->b(+400) leaves c(+100)->d(-100) = 3 transfers.
    // Case where greedy gets 4 transfers vs optimal 3 transfers:
    // {a:+7, b:+3, c:+2, d:-5, e:-4, f:-3}
    // Subsets: {b:+3, f:-3} (1 transfer) + {a:+7, e:-4, c:+2, d:-5} -> wait {a:+7, d:-5, c:+2} nope: {a:+7, d:-5, ...}
    // Classic greedy sub-optimality: {a:+10, b:+6, c:-8, d:-5, e:-3} -> zero-sum subsets? none except full.
    // Two independent pairs with deceptive largest elements:
    // Creditors: [10, 6], Debtors: [8, 8] -> 3 transfers; vs {a:+9, b:+6, c:+5, d:-9, e:-7, f:-4}: greedy 9->9, then [6,5] vs [7,4] -> 4 transfers.
    // Take {a:+11, b:+5, c:-7, d:-6, e:-3}: subsets {a:+11, ...}? Check {a:+6, b:+4, c:+5, d:-9, e:-6}
    // {c:+6, e:-6} = 1 transfer; {a:+5, b:+4, d:-9} = 2 transfers => OPTIMAL = 3!
    // What does greedy do on {a:+9, b:+5, c:+4, d:-10, e:-8}? Greedy matches 10->9 (rem -1), 8->5 (rem -3), 3->4 (rem +1), 1->1 = 4 transfers (optimal is 4 here).
    // On {a:+10, b:+6, c:+5, d:-11, e:-10}: optimal pairs {10,-10} (1 transfer) + {6,5,-11} (2 transfers) = 3!
    // Greedy sorts creditors [10,6,5] debtors [11,10]: 11->10 (rem -1), 10->6 (rem -4), 4->5 (rem +1), 1->1 = 4 transfers!
    const tricky = {
      a: 1000,
      b: 600,
      c: 500,
      d: -1100,
      e: -1000,
    };
    expect(simplifyDebts(tricky)).toHaveLength(4);
    const exact = optimalSettlement(tricky);
    expect(exact).toHaveLength(3);

    // Verify transfers clear every balance to 0
    const after: Record<string, number> = { ...tricky };
    for (const t of exact) {
      after[t.fromMemberId] += t.amountMinor;
      after[t.toMemberId] -= t.amountMinor;
    }
    expect(Object.values(after).every((v) => v === 0)).toBe(true);
  });

  it('B2 & B8: explains balances accurately and splits by shares and percents with zero remainder drift', () => {
    const demo = createRajasthanDemoBundle();
    const explanation = explainBalance(
      demo.members[3].id, // Neha (joined Day 4)
      demo.expenses,
      demo.members,
      'Asia/Kolkata'
    );
    expect(explanation).not.toBeNull();
    expect(explanation?.excludedBeforeJoinCount).toBe(2); // Chokhi Dhani dinner + Pushkar safari

    const shareSplit = calculateSharesSplit(10001, { a: 2, b: 1, c: 1 }, 'b');
    expect(Object.values(shareSplit).reduce((s, x) => s + x, 0)).toBe(10001);
    expect(shareSplit.b).toBeGreaterThanOrEqual(shareSplit.c);

    const pctSplit = calculatePercentSplit(10000, { a: 50, b: 30, c: 20 });
    expect(pctSplit).toEqual({ a: 5000, b: 3000, c: 2000 });
  });

  it('C1: fast-check property invariants (splits sum exactly, balances sum to 0, optimal <= greedy)', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 2, max: 9 }),
        fc.integer({ min: 1, max: 1_000_000 }),
        fc.integer({ min: 0, max: 8 }),
        fc.array(fc.integer({ min: 1, max: 5 }), {
          minLength: 9,
          maxLength: 9,
        }),
        (nMembers, amount, payerIdxRaw, rawWeights) => {
          const ids = Array.from({ length: nMembers }, (_, i) => `m${i}`);
          const payer = ids[payerIdxRaw % nMembers];

          const eq = calculateEqualSplit(amount, ids, payer);
          expect(Object.values(eq).reduce((s, x) => s + x, 0)).toBe(amount);

          const weights: Record<string, number> = {};
          ids.forEach((id, idx) => {
            weights[id] = rawWeights[idx];
          });
          const sh = calculateSharesSplit(amount, weights, payer);
          expect(Object.values(sh).reduce((s, x) => s + x, 0)).toBe(amount);

          // Percent split summing to 100 across nMembers
          const basePct = Math.floor(100 / nMembers);
          const remPct = 100 - basePct * nMembers;
          const pctMap: Record<string, number> = {};
          ids.forEach((id, idx) => {
            pctMap[id] = idx === 0 ? basePct + remPct : basePct;
          });
          const pct = calculatePercentSplit(amount, pctMap, payer);
          expect(Object.values(pct).reduce((s, x) => s + x, 0)).toBe(amount);

          const net: Record<string, number> = {};
          ids.forEach((id) => {
            net[id] = (id === payer ? amount : 0) - sh[id];
          });
          expect(Object.values(net).reduce((s, x) => s + x, 0)).toBe(0);

          const greedy = simplifyDebts(net);
          const opt = optimalSettlement(net);
          expect(opt.length).toBeLessThanOrEqual(greedy.length);

          const settled = { ...net };
          for (const tr of opt) {
            expect(tr.amountMinor).toBeGreaterThan(0);
            settled[tr.fromMemberId] += tr.amountMinor;
            settled[tr.toMemberId] -= tr.amountMinor;
          }
          expect(Object.values(settled).every((v) => v === 0)).toBe(true);
        }
      ),
      { numRuns: 200 }
    );
  });
});
