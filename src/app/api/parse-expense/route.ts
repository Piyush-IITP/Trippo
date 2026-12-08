import { GoogleGenAI } from '@google/genai';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { toMinorUnits } from '@/lib/finance';
import { logger } from '@/lib/logger';
import { parseExpenseDeterministic } from '@/lib/nl-parser';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import type { ExpenseCategory, SplitType, TripMember } from '@/lib/types';

const RequestSchema = z.object({
  text: z.string().min(1).max(400),
  members: z.array(
    z.object({
      id: z.string(),
      display_name: z.string(),
      trip_id: z.string().optional(),
      user_id: z.string().nullable().optional(),
      email: z.string().nullable().optional(),
      upi_id: z.string().nullable().optional(),
      role: z.enum(['admin', 'member']).optional(),
      joined_at: z.string().optional(),
      left_at: z.string().nullable().optional(),
      is_active: z.boolean().optional(),
    })
  ),
});

const GeminiParsedSchema = z.object({
  title: z.string().min(1),
  amount_major: z.number().positive(),
  category: z.enum([
    'stay',
    'food',
    'transport',
    'activities',
    'shopping',
    'other',
  ]),
  payer_name: z.string().nullable(),
  participant_names: z.array(z.string()).nullable(),
  split_type: z.enum(['equal', 'exact']),
  is_fixed_cost: z.boolean(),
});

export async function POST(request: Request) {
  const rl = checkRateLimit(
    `parse-expense:${getClientIp(request)}`,
    25,
    60_000
  );
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded. Please try again shortly.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsedReq = RequestSchema.safeParse(body);
  if (!parsedReq.success) {
    return NextResponse.json(
      { error: 'Please enter a valid expense description' },
      { status: 400 }
    );
  }

  const { text } = parsedReq.data;
  const members: TripMember[] = parsedReq.data.members.map((m) => ({
    id: m.id,
    display_name: m.display_name,
    trip_id: m.trip_id ?? '',
    user_id: m.user_id ?? null,
    email: m.email ?? null,
    upi_id: m.upi_id ?? null,
    role: m.role ?? 'member',
    joined_at: m.joined_at ?? new Date().toISOString(),
    left_at: m.left_at ?? null,
    is_active: m.is_active ?? true,
  }));

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (apiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const memberNames = members.map((m) => m.display_name).join(', ');
      const prompt = [
        'Extract structured expense fields from this trip expense note.',
        `Trip members: ${memberNames}.`,
        'Return JSON only. Do not calculate per-person splits.',
        'If no specific subset of participants is named, set participant_names to null.',
        `Note: "${text}"`,
      ].join('\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input: prompt,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              amount_major: { type: 'number' },
              category: {
                type: 'string',
                enum: [
                  'stay',
                  'food',
                  'transport',
                  'activities',
                  'shopping',
                  'other',
                ],
              },
              payer_name: { type: ['string', 'null'] },
              participant_names: {
                type: ['array', 'null'],
                items: { type: 'string' },
              },
              split_type: { type: 'string', enum: ['equal', 'exact'] },
              is_fixed_cost: { type: 'boolean' },
            },
            required: [
              'title',
              'amount_major',
              'category',
              'payer_name',
              'participant_names',
              'split_type',
              'is_fixed_cost',
            ],
          },
        },
      });

      const rawText = interaction.output_text;
      if (rawText) {
        const json = GeminiParsedSchema.parse(JSON.parse(rawText));
        const matchMember = (name: string | null) => {
          if (!name) return null;
          const low = name.toLowerCase();
          return (
            members.find(
              (m) =>
                m.display_name.toLowerCase() === low ||
                m.display_name.toLowerCase().startsWith(low)
            )?.id ?? null
          );
        };

        const participantIds = json.participant_names
          ? json.participant_names
              .map((n) => matchMember(n))
              .filter((id): id is string => Boolean(id))
          : null;

        return NextResponse.json({
          title: json.title,
          amountMinor: toMinorUnits(json.amount_major),
          category: json.category as ExpenseCategory,
          paidByMemberId: matchMember(json.payer_name),
          splitType: json.split_type as SplitType,
          participantIds:
            participantIds && participantIds.length > 0 ? participantIds : null,
          isFixedCost: json.is_fixed_cost,
          source: 'gemini',
        });
      }
    } catch (err) {
      logger.warn('parse-expense Gemini fallback', err);
      // Fall back cleanly to deterministic parser below
    }
  }

  const fallback = parseExpenseDeterministic(text, members);
  return NextResponse.json(fallback);
}
