import { toMinorUnits } from './finance';
import type { ExpenseCategory, SplitType, TripMember } from './types';

export interface ParsedExpenseDraft {
  title: string;
  amountMinor: number | null;
  category: ExpenseCategory;
  paidByMemberId: string | null;
  splitType: SplitType;
  participantIds: string[] | null; // null means use default eligible members
  isFixedCost: boolean;
  source: 'gemini' | 'regex';
}

const CATEGORY_KEYWORDS: Record<ExpenseCategory, string[]> = {
  stay: [
    'hotel',
    'hostel',
    'stay',
    'room',
    'resort',
    'airbnb',
    'villa',
    'camp',
    'booking',
    'lodge',
  ],
  food: [
    'dinner',
    'lunch',
    'breakfast',
    'food',
    'cafe',
    'coffee',
    'chai',
    'drinks',
    'meal',
    'snacks',
    'thali',
    'restaurant',
    'pizza',
  ],
  transport: [
    'cab',
    'taxi',
    'uber',
    'ola',
    'auto',
    'train',
    'flight',
    'bus',
    'fuel',
    'petrol',
    'diesel',
    'scooter',
    'bike',
    'rental',
    'toll',
    'metro',
  ],
  activities: [
    'ticket',
    'safari',
    'fort',
    'museum',
    'entry',
    'boating',
    'trek',
    'show',
    'guide',
    'paragliding',
    'activity',
    'tour',
  ],
  shopping: [
    'shop',
    'shopping',
    'souvenir',
    'market',
    'clothes',
    'handicraft',
    'gift',
    'bazaar',
  ],
  other: [],
};

/**
 * Deterministic natural-language parser for quick-add strings such as:
 * "Riya paid 2400 for Jaipur dinner split equally"
 * "Aman paid 9000 for Jaipur Hotel fixed cost between Aman, Riya, Karan"
 */
export function parseExpenseDeterministic(
  input: string,
  members: TripMember[]
): ParsedExpenseDraft {
  const normalized = input.trim();
  const lower = normalized.toLowerCase();

  // 1. Extract amount (supports ₹1,200, Rs 2400, 1450.50, etc.)
  let amountMinor: number | null = null;
  const amountRegex = /(?:₹|rs\.?|inr|\$|€|£)?\s*(\d[\d,]*(?:\.\d{1,2})?)/i;
  const amountMatch = normalized.match(amountRegex);
  if (amountMatch?.[1]) {
    try {
      const parsed = toMinorUnits(amountMatch[1]);
      if (parsed > 0) amountMinor = parsed;
    } catch {
      amountMinor = null;
    }
  }

  // 2. Detect payer (prefer member name appearing before "paid" or first mentioned member)
  let paidByMemberId: string | null = null;
  const paidVerbIdx = lower.indexOf(' paid');
  const searchPayerZone =
    paidVerbIdx > 0 ? lower.slice(0, paidVerbIdx + 5) : lower;

  for (const member of members) {
    const firstName = member.display_name.toLowerCase().split(' ')[0];
    if (
      searchPayerZone.includes(member.display_name.toLowerCase()) ||
      new RegExp(`\\b${escapeRegExp(firstName)}\\b`, 'i').test(searchPayerZone)
    ) {
      paidByMemberId = member.id;
      break;
    }
  }
  if (!paidByMemberId) {
    for (const member of members) {
      const firstName = member.display_name.toLowerCase().split(' ')[0];
      if (new RegExp(`\\b${escapeRegExp(firstName)}\\b`, 'i').test(lower)) {
        paidByMemberId = member.id;
        break;
      }
    }
  }

  // 3. Detect explicit participant subset if "between"/"among"/"with" or "only" is used
  let participantIds: string[] | null = null;
  const splitClauseMatch = lower.match(/\b(?:between|among|with|only)\b(.*)$/i);
  if (splitClauseMatch?.[1]) {
    const clause = splitClauseMatch[1];
    const mentioned = members.filter((m) => {
      const firstName = m.display_name.toLowerCase().split(' ')[0];
      return new RegExp(`\\b${escapeRegExp(firstName)}\\b`, 'i').test(clause);
    });
    if (mentioned.length > 0) {
      participantIds = mentioned.map((m) => m.id);
    }
  }

  // 4. Detect category from keywords
  let category: ExpenseCategory = 'other';
  for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS) as [
    ExpenseCategory,
    string[],
  ][]) {
    if (
      keywords.some((kw) =>
        new RegExp(`\\b${escapeRegExp(kw)}\\b`, 'i').test(lower)
      )
    ) {
      category = cat;
      break;
    }
  }

  // 5. Fixed cost & split type
  const isFixedCost = /\b(?:fixed|upfront|advance|prepaid)\b/i.test(lower);
  const splitType: SplitType = /\b(?:exact|custom|unequal)\b/i.test(lower)
    ? 'exact'
    : 'equal';

  // 6. Clean title extraction ("... for <TITLE> split ...")
  let title = '';
  const forMatch = normalized.match(
    /\bfor\s+(.+?)(?:\s+\b(?:split|between|among|with|equally|fixed|upfront)\b|$)/i
  );
  if (forMatch?.[1]) {
    title = forMatch[1].trim();
  } else {
    title = normalized
      .replace(amountRegex, '')
      .replace(
        /\b(?:paid|for|split|equally|equal|between|among|only|fixed|cost|upfront)\b/gi,
        ''
      )
      .replace(/\s+/g, ' ')
      .trim();
  }

  if (!title) title = 'Trip Expense';
  title = title.charAt(0).toUpperCase() + title.slice(1);

  return {
    title,
    amountMinor,
    category,
    paidByMemberId,
    splitType,
    participantIds,
    isFixedCost,
    source: 'regex',
  };
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
