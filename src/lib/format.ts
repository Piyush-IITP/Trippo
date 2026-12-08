import type { Settlement } from './finance';
import type { ExpenseCategory, TravelMode, Trip, TripMember } from './types';

export const CURRENCY_CONFIG: Record<
  string,
  { symbol: string; locale: string; label: string }
> = {
  INR: { symbol: '₹', locale: 'en-IN', label: 'INR (₹)' },
  USD: { symbol: '$', locale: 'en-US', label: 'USD ($)' },
  EUR: { symbol: '€', locale: 'de-DE', label: 'EUR (€)' },
  GBP: { symbol: '£', locale: 'en-GB', label: 'GBP (£)' },
  THB: { symbol: '฿', locale: 'th-TH', label: 'THB (฿)' },
  AED: { symbol: 'AED ', locale: 'en-AE', label: 'AED' },
};

export function formatMoney(
  minorAmount: number,
  currency: string = 'INR',
  options?: { showSign?: boolean; compactDecimals?: boolean }
): string {
  const cfg = CURRENCY_CONFIG[currency] ?? CURRENCY_CONFIG.INR;
  const isNegative = minorAmount < 0;
  const absMajor = Math.abs(minorAmount) / 100;

  const hasFraction = Math.abs(minorAmount) % 100 !== 0;
  const formattedNumber = absMajor.toLocaleString(cfg.locale, {
    minimumFractionDigits: options?.compactDecimals && !hasFraction ? 0 : 2,
    maximumFractionDigits: 2,
  });

  const prefix = isNegative
    ? '-'
    : options?.showSign && minorAmount > 0
      ? '+'
      : '';
  return `${prefix}${cfg.symbol}${formattedNumber}`;
}

export function formatDateShort(isoOrDate: string): string {
  const date = new Date(isoOrDate);
  if (Number.isNaN(date.getTime())) return isoOrDate;
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

export function formatDateTimeReadable(iso: string | null): string {
  if (!iso) return 'Not set';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function toDatetimeLocalValue(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export const CATEGORY_META: Record<
  ExpenseCategory,
  { label: string; color: string; bgClass: string; textClass: string }
> = {
  stay: {
    label: 'Stay',
    color: '#818cf8',
    bgClass: 'border-indigo-400/35 bg-indigo-500/15 text-indigo-200',
    textClass: 'text-indigo-300',
  },
  food: {
    label: 'Food & Dining',
    color: '#fb923c',
    bgClass: 'border-orange-400/35 bg-orange-500/15 text-orange-200',
    textClass: 'text-orange-300',
  },
  transport: {
    label: 'Transport',
    color: '#38bdf8',
    bgClass: 'border-sky-400/35 bg-sky-500/15 text-sky-200',
    textClass: 'text-sky-300',
  },
  activities: {
    label: 'Activities',
    color: '#34d399',
    bgClass: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200',
    textClass: 'text-emerald-300',
  },
  shopping: {
    label: 'Shopping',
    color: '#f472b6',
    bgClass: 'border-pink-400/35 bg-pink-500/15 text-pink-200',
    textClass: 'text-pink-300',
  },
  other: {
    label: 'Other',
    color: '#94a3b8',
    bgClass: 'border-white/20 bg-white/10 text-white/80',
    textClass: 'text-white/75',
  },
};

export const TRAVEL_MODE_META: Record<
  TravelMode,
  { label: string; color: string; dashArray?: string; badgeClass: string }
> = {
  car: {
    label: 'Cab / Car',
    color: '#34d399',
    badgeClass: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200',
  },
  bus: {
    label: 'Bus',
    color: '#a78bfa',
    badgeClass: 'border-violet-400/35 bg-violet-500/15 text-violet-200',
  },
  train: {
    label: 'Train',
    color: '#fb923c',
    badgeClass: 'border-orange-400/35 bg-orange-500/15 text-orange-200',
  },
  flight: {
    label: 'Flight',
    color: '#38bdf8',
    dashArray: '8 6',
    badgeClass: 'border-sky-400/35 bg-sky-500/15 text-sky-200',
  },
  bike: {
    label: 'Bike / Scooter',
    color: '#2dd4bf',
    badgeClass: 'border-teal-400/35 bg-teal-500/15 text-teal-200',
  },
  walking: {
    label: 'Walking',
    color: '#94a3b8',
    dashArray: '2 6',
    badgeClass: 'border-white/20 bg-white/10 text-white/85',
  },
};

export function buildUpiUri(params: {
  upiId: string;
  payeeName: string;
  amountMinor?: number;
  tripName: string;
  currency?: string;
}): string {
  const query = new URLSearchParams({
    pa: params.upiId,
    pn: params.payeeName,
    cu: params.currency || 'INR',
    tn: `Trippo - ${params.tripName}`.slice(0, 50),
  });
  if (params.amountMinor && params.amountMinor > 0) {
    query.set('am', (params.amountMinor / 100).toFixed(2));
  }
  return `upi://pay?${query.toString()}`;
}

export function buildWhatsAppSummary(params: {
  trip: Trip;
  members: TripMember[];
  totalMinor: number;
  settlements: Settlement[];
  perPersonAverageMinor: number;
}): string {
  const memberById = new Map(params.members.map((m) => [m.id, m]));
  const lines: string[] = [
    `✈️ *${params.trip.name}* (${params.trip.origin} → ${params.trip.destination})`,
    `📅 ${formatDateShort(params.trip.start_date)} – ${formatDateShort(params.trip.end_date)}`,
    ``,
    `💰 *Total Spend:* ${formatMoney(params.totalMinor, params.trip.base_currency)}`,
    `👥 *Avg per Member:* ${formatMoney(params.perPersonAverageMinor, params.trip.base_currency)}`,
    ``,
    `🤝 *Simplified Settlement Plan:*`,
  ];

  if (params.settlements.length === 0) {
    lines.push('✅ Everyone is completely settled! Zero transfers needed.');
  } else {
    params.settlements.forEach((s, index) => {
      const fromName = memberById.get(s.fromMemberId)?.display_name ?? 'Member';
      const toMember = memberById.get(s.toMemberId);
      const toName = toMember?.display_name ?? 'Member';
      const upiHint = toMember?.upi_id ? ` (UPI: ${toMember.upi_id})` : '';
      lines.push(
        `${index + 1}. *${fromName}* pays *${toName}* ${formatMoney(
          s.amountMinor,
          params.trip.base_currency
        )}${upiHint}`
      );
    });
  }

  lines.push('');
  lines.push('_Generated via Trippo_');
  return lines.join('\n');
}
