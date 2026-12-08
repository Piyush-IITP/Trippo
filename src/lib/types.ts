export type TravelMode =
  'car' | 'bus' | 'train' | 'flight' | 'bike' | 'walking';

export type ExpenseCategory =
  'stay' | 'food' | 'transport' | 'activities' | 'shopping' | 'other';

export type SplitType = 'equal' | 'exact' | 'shares' | 'percent';

export type MemberRole = 'admin' | 'member';

export type TripStatus = 'active' | 'closed';

export type AuthProvider = 'mobile' | 'google' | 'email';

export type ThemePref = 'light' | 'dark';
export type NotificationPref = 'allow' | 'mute';

export interface AppProfile {
  id: string;
  auth_user_id: string | null;
  display_name: string;
  mobile_no: string | null;
  email: string | null;
  location?: string | null;
  avatar_data?: string | null;
  theme_pref?: ThemePref;
  language_pref?: string;
  notification_pref?: NotificationPref;
  upi_id: string | null;
  upi_number?: string | null;
  upi_qr_data?: string | null;
  bank_account_name?: string | null;
  bank_name?: string | null;
  bank_account_number?: string | null;
  bank_ifsc?: string | null;
  auth_provider: AuthProvider;
  created_at: string;
  updated_at: string;
}

export interface Trip {
  id: string;
  name: string;
  origin: string;
  destination: string;
  start_date: string; // YYYY-MM-DD
  end_date: string; // YYYY-MM-DD
  base_currency: string;
  timezone?: string;
  join_code: string;
  status: TripStatus;
  is_demo: boolean;
  created_by: string | null;
  owner_profile_id?: string | null;
  created_at: string;
  updated_at: string;
}

export interface TripMember {
  id: string;
  trip_id: string;
  user_id: string | null;
  profile_id?: string | null;
  display_name: string;
  email: string | null;
  mobile_no?: string | null;
  upi_id: string | null;
  upi_number?: string | null;
  upi_qr_data?: string | null;
  bank_account_name?: string | null;
  bank_name?: string | null;
  bank_account_number?: string | null;
  bank_ifsc?: string | null;
  role: MemberRole;
  joined_at: string;
  left_at: string | null;
  is_active: boolean;
}

export interface RouteStop {
  id: string;
  trip_id: string;
  name: string;
  stop_order: number;
  travel_mode_from_prev: TravelMode | null;
  arrival_at: string | null;
  departure_at: string | null;
  duration_hours: number | null;
  notes: string | null;
  lat: number | null;
  lng: number | null;
  updated_at: string;
}

export interface ExpenseSplit {
  id: string;
  expense_id: string;
  member_id: string;
  share_minor: number;
}

export interface Expense {
  id: string;
  trip_id: string;
  title: string;
  amount_minor: number;
  category: ExpenseCategory;
  expense_date: string;
  paid_by_member_id: string;
  split_type: SplitType;
  is_fixed_cost: boolean;
  override_ineligible: boolean;
  created_by_member_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ExpenseWithSplits extends Expense {
  splits: ExpenseSplit[];
}

export interface TripActivity {
  id: string;
  trip_id: string;
  actor_name: string;
  action: string;
  created_at: string;
}

export interface TripBundle {
  trip: Trip;
  members: TripMember[];
  stops: RouteStop[];
  expenses: ExpenseWithSplits[];
  activities: TripActivity[];
}
