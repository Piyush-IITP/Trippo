import { calculateEqualSplit } from './finance';
import type {
  ExpenseWithSplits,
  RouteStop,
  Trip,
  TripActivity,
  TripBundle,
  TripMember,
} from './types';

export const DEMO_TRIP_ID = '11111111-1111-4111-8111-111111111111';
export const DEMO_JOIN_CODE = 'RAJASTHAN6';

export const DEMO_MEMBER_IDS = {
  aman: '22222222-2222-4222-8222-222222222201',
  riya: '22222222-2222-4222-8222-222222222202',
  karan: '22222222-2222-4222-8222-222222222203',
  neha: '22222222-2222-4222-8222-222222222204',
} as const;

export const DEMO_STOP_IDS = {
  delhi: '33333333-3333-4333-8333-333333333301',
  jaipur: '33333333-3333-4333-8333-333333333302',
  ajmer: '33333333-3333-4333-8333-333333333303',
  pushkar: '33333333-3333-4333-8333-333333333304',
  udaipur: '33333333-3333-4333-8333-333333333305',
} as const;

export const DEMO_EXPENSE_IDS = {
  hotel: '44444444-4444-4444-8444-444444444401',
  dinner: '44444444-4444-4444-8444-444444444402',
  safari: '44444444-4444-4444-8444-444444444403',
  scooter: '44444444-4444-4444-8444-444444444404',
  lunch: '44444444-4444-4444-8444-444444444405',
} as const;

export function createRajasthanDemoBundle(): TripBundle {
  const now = '2026-03-01T08:00:00.000Z';

  const trip: Trip = {
    id: DEMO_TRIP_ID,
    name: 'Royal Rajasthan Roadtrip',
    origin: 'Delhi',
    destination: 'Udaipur',
    start_date: '2026-03-01',
    end_date: '2026-03-06',
    base_currency: 'INR',
    join_code: DEMO_JOIN_CODE,
    status: 'active',
    is_demo: true,
    created_by: null,
    created_at: now,
    updated_at: '2026-03-05T14:00:00.000Z',
  };

  const members: TripMember[] = [
    {
      id: DEMO_MEMBER_IDS.aman,
      trip_id: DEMO_TRIP_ID,
      user_id: null,
      display_name: 'Aman',
      email: 'aman@trippo.demo',
      upi_id: 'aman.sharma@okaxis',
      upi_number: '9876543210',
      bank_account_name: 'Aman Sharma',
      bank_name: 'HDFC Bank',
      bank_account_number: '50100482910421',
      bank_ifsc: 'HDFC0000240',
      role: 'admin',
      joined_at: '2026-03-01T08:00:00.000Z',
      left_at: null,
      is_active: true,
    },
    {
      id: DEMO_MEMBER_IDS.riya,
      trip_id: DEMO_TRIP_ID,
      user_id: null,
      display_name: 'Riya',
      email: 'riya@trippo.demo',
      upi_id: 'riya.verma@okicici',
      upi_number: '9820112233',
      bank_account_name: 'Riya Verma',
      bank_name: 'ICICI Bank',
      bank_account_number: '000401542980',
      bank_ifsc: 'ICIC0000004',
      role: 'member',
      joined_at: '2026-03-01T08:00:00.000Z',
      left_at: null,
      is_active: true,
    },
    {
      id: DEMO_MEMBER_IDS.karan,
      trip_id: DEMO_TRIP_ID,
      user_id: null,
      display_name: 'Karan',
      email: 'karan@trippo.demo',
      upi_id: 'karan.mehta@ybl',
      role: 'member',
      joined_at: '2026-03-01T08:00:00.000Z',
      left_at: null,
      is_active: true,
    },
    {
      id: DEMO_MEMBER_IDS.neha,
      trip_id: DEMO_TRIP_ID,
      user_id: null,
      display_name: 'Neha',
      email: 'neha@trippo.demo',
      upi_id: 'neha.kapoor@oksbi',
      role: 'member',
      joined_at: '2026-03-04T09:00:00.000Z', // Joined Day 4
      left_at: null,
      is_active: true,
    },
  ];

  const stops: RouteStop[] = [
    {
      id: DEMO_STOP_IDS.delhi,
      trip_id: DEMO_TRIP_ID,
      name: 'Delhi',
      stop_order: 0,
      travel_mode_from_prev: null,
      arrival_at: null,
      departure_at: '2026-03-01T06:00:00.000Z',
      duration_hours: null,
      notes: 'Board Shatabdi Express from New Delhi Station (NDLS)',
      lat: 28.6139,
      lng: 77.209,
      updated_at: now,
    },
    {
      id: DEMO_STOP_IDS.jaipur,
      trip_id: DEMO_TRIP_ID,
      name: 'Jaipur',
      stop_order: 1,
      travel_mode_from_prev: 'train',
      arrival_at: '2026-03-01T10:45:00.000Z',
      departure_at: '2026-03-03T08:30:00.000Z',
      duration_hours: 46,
      notes: 'Amber Fort, Hawa Mahal & Chokhi Dhani dinner',
      lat: 26.9124,
      lng: 75.7873,
      updated_at: now,
    },
    {
      id: DEMO_STOP_IDS.ajmer,
      trip_id: DEMO_TRIP_ID,
      name: 'Ajmer',
      stop_order: 2,
      travel_mode_from_prev: 'car',
      arrival_at: '2026-03-03T11:00:00.000Z',
      departure_at: '2026-03-03T14:30:00.000Z',
      duration_hours: 3.5,
      notes: 'Inserted mid-route stop: Dargah Sharif & Ana Sagar Lake',
      lat: 26.4499,
      lng: 74.6399,
      updated_at: now,
    },
    {
      id: DEMO_STOP_IDS.pushkar,
      trip_id: DEMO_TRIP_ID,
      name: 'Pushkar',
      stop_order: 3,
      travel_mode_from_prev: 'car',
      arrival_at: '2026-03-03T15:15:00.000Z',
      departure_at: '2026-03-05T07:30:00.000Z',
      duration_hours: 40,
      notes:
        'Neha joins Day 4 morning! Sunset café, camel safari & scooter ride',
      lat: 26.4897,
      lng: 74.5511,
      updated_at: now,
    },
    {
      id: DEMO_STOP_IDS.udaipur,
      trip_id: DEMO_TRIP_ID,
      name: 'Udaipur',
      stop_order: 4,
      travel_mode_from_prev: 'bus',
      arrival_at: '2026-03-05T13:00:00.000Z',
      departure_at: '2026-03-06T18:00:00.000Z',
      duration_hours: 29,
      notes: 'City Palace, Lake Pichola sunset boat & final group dinner',
      lat: 24.5854,
      lng: 73.7125,
      updated_at: now,
    },
  ];

  const makeExpense = (params: {
    id: string;
    title: string;
    amountMinor: number;
    category: ExpenseWithSplits['category'];
    date: string;
    paidBy: string;
    participants: string[];
    isFixedCost?: boolean;
  }): ExpenseWithSplits => {
    const shareMap = calculateEqualSplit(
      params.amountMinor,
      params.participants
    );
    return {
      id: params.id,
      trip_id: DEMO_TRIP_ID,
      title: params.title,
      amount_minor: params.amountMinor,
      category: params.category,
      expense_date: params.date,
      paid_by_member_id: params.paidBy,
      split_type: 'equal',
      is_fixed_cost: Boolean(params.isFixedCost),
      override_ineligible: false,
      created_by_member_id: params.paidBy,
      created_at: params.date,
      updated_at: params.date,
      splits: Object.entries(shareMap).map(([member_id, share_minor], idx) => ({
        id: `66666666-6666-4666-8666-66666666${params.id.slice(-2)}${String(idx + 1).padStart(2, '0')}`,
        expense_id: params.id,
        member_id,
        share_minor,
      })),
    };
  };

  const day1To3Members = [
    DEMO_MEMBER_IDS.aman,
    DEMO_MEMBER_IDS.riya,
    DEMO_MEMBER_IDS.karan,
  ];
  const allFourMembers = [
    DEMO_MEMBER_IDS.aman,
    DEMO_MEMBER_IDS.riya,
    DEMO_MEMBER_IDS.karan,
    DEMO_MEMBER_IDS.neha,
  ];

  const expenses: ExpenseWithSplits[] = [
    makeExpense({
      id: DEMO_EXPENSE_IDS.hotel,
      title: 'Jaipur Heritage Hotel (Upfront Booking)',
      amountMinor: 900000, // ₹9,000
      category: 'stay',
      date: '2026-03-01T11:00:00.000Z',
      paidBy: DEMO_MEMBER_IDS.aman,
      participants: day1To3Members,
      isFixedCost: true,
    }),
    makeExpense({
      id: DEMO_EXPENSE_IDS.dinner,
      title: 'Chokhi Dhani Jaipur Dinner',
      amountMinor: 240000, // ₹2,400
      category: 'food',
      date: '2026-03-02T20:30:00.000Z',
      paidBy: DEMO_MEMBER_IDS.riya,
      participants: day1To3Members,
    }),
    makeExpense({
      id: DEMO_EXPENSE_IDS.safari,
      title: 'Pushkar Camel Safari & Sunset Café',
      amountMinor: 150000, // ₹1,500
      category: 'activities',
      date: '2026-03-03T17:15:00.000Z',
      paidBy: DEMO_MEMBER_IDS.aman,
      participants: day1To3Members,
    }),
    makeExpense({
      id: DEMO_EXPENSE_IDS.scooter,
      title: 'Scooter Rental (Neha joined Day 4)',
      amountMinor: 120000, // ₹1,200
      category: 'transport',
      date: '2026-03-04T11:00:00.000Z',
      paidBy: DEMO_MEMBER_IDS.karan,
      participants: allFourMembers,
    }),
    makeExpense({
      id: DEMO_EXPENSE_IDS.lunch,
      title: 'Udaipur Lake Pichola Lunch',
      amountMinor: 200000, // ₹2,000
      category: 'food',
      date: '2026-03-05T13:30:00.000Z',
      paidBy: DEMO_MEMBER_IDS.riya,
      participants: allFourMembers,
    }),
  ];

  const activities: TripActivity[] = [
    {
      id: '55555555-5555-4555-8555-555555555508',
      trip_id: DEMO_TRIP_ID,
      actor_name: 'Riya',
      action:
        'Added expense "Udaipur Lake Pichola Lunch" (₹2,000 split 4 ways)',
      created_at: '2026-03-05T13:30:00.000Z',
    },
    {
      id: '55555555-5555-4555-8555-555555555507',
      trip_id: DEMO_TRIP_ID,
      actor_name: 'Karan',
      action:
        'Added expense "Scooter Rental" (₹1,200 split 4 ways including Neha)',
      created_at: '2026-03-04T11:00:00.000Z',
    },
    {
      id: '55555555-5555-4555-8555-555555555506',
      trip_id: DEMO_TRIP_ID,
      actor_name: 'Neha',
      action: 'Joined the trip on Day 4 via invite code RAJASTHAN6',
      created_at: '2026-03-04T09:00:00.000Z',
    },
    {
      id: '55555555-5555-4555-8555-555555555505',
      trip_id: DEMO_TRIP_ID,
      actor_name: 'Aman',
      action:
        'Added expense "Pushkar Camel Safari & Sunset Café" (₹1,500 split 3 ways)',
      created_at: '2026-03-03T17:15:00.000Z',
    },
    {
      id: '55555555-5555-4555-8555-555555555504',
      trip_id: DEMO_TRIP_ID,
      actor_name: 'Aman',
      action: 'Inserted intermediate stop "Ajmer" between Jaipur and Pushkar',
      created_at: '2026-03-03T10:15:00.000Z',
    },
    {
      id: '55555555-5555-4555-8555-555555555503',
      trip_id: DEMO_TRIP_ID,
      actor_name: 'Riya',
      action:
        'Added expense "Chokhi Dhani Jaipur Dinner" (₹2,400 split 3 ways)',
      created_at: '2026-03-02T20:30:00.000Z',
    },
    {
      id: '55555555-5555-4555-8555-555555555502',
      trip_id: DEMO_TRIP_ID,
      actor_name: 'Aman',
      action: 'Added fixed upfront expense "Jaipur Heritage Hotel" (₹9,000)',
      created_at: '2026-03-01T11:00:00.000Z',
    },
    {
      id: '55555555-5555-4555-8555-555555555501',
      trip_id: DEMO_TRIP_ID,
      actor_name: 'Aman',
      action: 'Created Royal Rajasthan Roadtrip (Delhi → Udaipur)',
      created_at: '2026-03-01T08:00:00.000Z',
    },
  ];

  return { trip, members, stops, expenses, activities };
}
