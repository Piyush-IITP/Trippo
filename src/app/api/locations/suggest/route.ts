import { NextResponse } from 'next/server';
import { z } from 'zod';
import { type LocationSuggestion, suggestLocalPlaces } from '@/lib/geocoding';
import { logger } from '@/lib/logger';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

const QuerySchema = z.object({
  q: z.string().trim().max(100),
});

interface CachedEntry {
  expiresAt: number;
  suggestions: LocationSuggestion[];
}

const SUGGESTION_CACHE = new Map<string, CachedEntry>();
const CACHE_TTL_MS = 10 * 60 * 1000;

interface NominatimSearchResult {
  name?: string;
  display_name?: string;
  lat?: string;
  lon?: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    state_district?: string;
    state?: string;
    country?: string;
  };
}

function formatNominatimSuggestion(
  row: NominatimSearchResult
): LocationSuggestion | null {
  const lat = Number(row.lat);
  const lng = Number(row.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  const displayParts = (row.display_name || '')
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);

  const primaryName =
    row.name?.trim() ||
    row.address?.city ||
    row.address?.town ||
    row.address?.village ||
    displayParts[0] ||
    '';

  if (!primaryName) return null;

  const regionParts = [
    row.address?.state || row.address?.state_district || displayParts[1],
    row.address?.country || displayParts[displayParts.length - 1],
  ].filter((part, idx, arr): part is string =>
    Boolean(part && part !== primaryName && arr.indexOf(part) === idx)
  );

  return {
    name: primaryName,
    region: regionParts.join(', ') || displayParts.slice(1, 3).join(', '),
    lat,
    lng,
    source: 'map',
  };
}

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`loc-suggest:${ip}`, 60, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { suggestions: suggestLocalPlaces(''), error: 'Too many requests' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
    );
  }

  const { searchParams } = new URL(request.url);
  const parsed = QuerySchema.safeParse({ q: searchParams.get('q') ?? '' });
  if (!parsed.success) {
    return NextResponse.json(
      { suggestions: [], error: 'Invalid search query' },
      { status: 400 }
    );
  }

  const q = parsed.data.q;
  const local = suggestLocalPlaces(q, 6);

  if (q.length < 2) {
    return NextResponse.json({ suggestions: local });
  }

  const cacheKey = q.toLowerCase();
  const cached = SUGGESTION_CACHE.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return NextResponse.json({ suggestions: cached.suggestions });
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&q=${encodeURIComponent(
      q
    )}`;

    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'Accept-Language': 'en',
        'User-Agent': 'Trippo-Trip-Planner/1.0',
      },
    });
    clearTimeout(timer);

    if (!res.ok) {
      return NextResponse.json({ suggestions: local });
    }

    const rows = (await res.json()) as NominatimSearchResult[];
    const seen = new Set(local.map((item) => item.name.toLowerCase()));
    const combined: LocationSuggestion[] = [...local];

    for (const row of rows) {
      const formatted = formatNominatimSuggestion(row);
      if (!formatted) continue;
      const key = `${formatted.name.toLowerCase()}|${formatted.region.toLowerCase()}`;
      const nameOnly = formatted.name.toLowerCase();
      if (seen.has(key) || seen.has(nameOnly)) continue;
      seen.add(key);
      seen.add(nameOnly);
      combined.push(formatted);
      if (combined.length >= 7) break;
    }

    if (SUGGESTION_CACHE.size > 400) {
      SUGGESTION_CACHE.clear();
    }
    SUGGESTION_CACHE.set(cacheKey, {
      expiresAt: Date.now() + CACHE_TTL_MS,
      suggestions: combined,
    });

    return NextResponse.json({ suggestions: combined });
  } catch (err) {
    logger.warn('Location suggestion fetch fallback', err);
    return NextResponse.json({ suggestions: local });
  }
}
