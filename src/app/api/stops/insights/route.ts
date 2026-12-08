import { GoogleGenAI } from '@google/genai';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { logger } from '@/lib/logger';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

const RequestSchema = z.object({
  stopName: z.string().min(1).max(120),
});

interface StopInsightsPayload {
  places: Array<{ name: string; why: string }>;
  food: Array<{ dish: string; where: string }>;
  tip: string;
}

const InsightsSchema = z.object({
  places: z
    .array(
      z.object({
        name: z.string().min(1),
        why: z.string().min(1),
      })
    )
    .max(4),
  food: z
    .array(
      z.object({
        dish: z.string().min(1),
        where: z.string().min(1),
      })
    )
    .max(3),
  tip: z.string().min(1),
});

const memoryCache = new Map<string, StopInsightsPayload>();

export async function POST(request: Request) {
  const rl = checkRateLimit(
    `stop-insights:${getClientIp(request)}`,
    25,
    60_000
  );
  if (!rl.allowed) {
    return NextResponse.json(
      {
        available: false,
        reason: 'Suggestions rate limit reached — please wait a minute',
      },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Please provide a valid stop name' },
      { status: 400 }
    );
  }

  const cleanName = parsed.data.stopName.trim();
  const cacheKey = cleanName.toLowerCase();

  const cached = memoryCache.get(cacheKey);
  if (cached) {
    return NextResponse.json({ available: true, cached: true, data: cached });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        available: false,
        reason: 'Suggestions unavailable right now',
      },
      { status: 200 }
    );
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      input: [
        `Return concise JSON travel suggestions for travelers visiting "${cleanName}".`,
        'Do not include prices or currency calculations.',
        'Include up to 3 top places to visit (with a short "why"), up to 2 must-try local foods (dish + where), and 1 concise best-time/travel tip.',
      ].join('\n'),
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            places: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  why: { type: 'string' },
                },
                required: ['name', 'why'],
              },
            },
            food: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  dish: { type: 'string' },
                  where: { type: 'string' },
                },
                required: ['dish', 'where'],
              },
            },
            tip: { type: 'string' },
          },
          required: ['places', 'food', 'tip'],
        },
      },
    });

    const rawText = interaction.output_text ?? '';
    const jsonData = JSON.parse(rawText);
    const validated = InsightsSchema.parse(jsonData);

    memoryCache.set(cacheKey, validated);
    return NextResponse.json({
      available: true,
      cached: false,
      data: validated,
    });
  } catch (err) {
    logger.warn('stop-insights Gemini fallback', err);
    return NextResponse.json(
      {
        available: false,
        reason: 'Suggestions unavailable right now',
      },
      { status: 200 }
    );
  }
}
