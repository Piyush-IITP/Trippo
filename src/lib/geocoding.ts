import { type PlaceSeed, POPULAR_PLACES } from './places-catalog';

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface LocationSuggestion {
  name: string;
  region: string;
  lat: number;
  lng: number;
  source: 'popular' | 'map';
}

const KNOWN_PLACES: Record<string, Coordinates> = Object.fromEntries(
  POPULAR_PLACES.flatMap((place) => [
    [place.name.toLowerCase(), { lat: place.lat, lng: place.lng }],
    ...(place.aliases ?? []).map((alias) => [
      alias.toLowerCase(),
      { lat: place.lat, lng: place.lng },
    ]),
  ])
);

/**
 * Registers user-selected suggestion coordinates at runtime so route stop lookup
 * resolves newly added towns immediately without redundant network geocoding.
 */
export function registerKnownPlace(placeName: string, coords: Coordinates) {
  const key = placeName.trim().toLowerCase();
  if (!key || !Number.isFinite(coords.lat) || !Number.isFinite(coords.lng)) {
    return;
  }
  KNOWN_PLACES[key] = { lat: coords.lat, lng: coords.lng };
}

/** Returns instant location suggestions from the curated catalog, ranking prefix matches first. */
export function suggestLocalPlaces(
  query: string,
  limit = 6
): LocationSuggestion[] {
  const q = query.trim().toLowerCase();
  const matches: Array<{ score: number; item: PlaceSeed }> = [];

  for (const place of POPULAR_PLACES) {
    if (!q) {
      matches.push({ score: 0, item: place });
      continue;
    }

    const nameLower = place.name.toLowerCase();
    const regionLower = place.region.toLowerCase();
    const aliasMatch = (place.aliases ?? []).some((a) =>
      a.toLowerCase().includes(q)
    );

    if (nameLower.startsWith(q)) {
      matches.push({ score: 3, item: place });
    } else if (nameLower.includes(q)) {
      matches.push({ score: 2, item: place });
    } else if (aliasMatch || regionLower.includes(q)) {
      matches.push({ score: 1, item: place });
    }
  }

  return matches
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ item }) => ({
      name: item.name,
      region: item.region,
      lat: item.lat,
      lng: item.lng,
      source: 'popular' as const,
    }));
}

/** Looks up coordinates from the offline hub dictionary or runtime suggestion cache. */
export function lookupFallbackCoords(placeName: string): Coordinates | null {
  const key = placeName.trim().toLowerCase();
  if (KNOWN_PLACES[key]) return KNOWN_PLACES[key];

  for (const [known, coords] of Object.entries(KNOWN_PLACES)) {
    if (key.includes(known) || known.includes(key)) {
      return coords;
    }
  }
  return null;
}

/**
 * Geocodes a stop name via OpenStreetMap Nominatim with a fast timeout and built-in fallback.
 * Never throws; returns null only if neither Nominatim nor fallback recognizes the place.
 */
export async function geocodeStopName(
  placeName: string
): Promise<Coordinates | null> {
  const trimmed = placeName.trim();
  if (!trimmed) return null;

  const fallback = lookupFallbackCoords(trimmed);
  if (fallback) return fallback;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
      trimmed
    )}`;

    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
      },
    });
    clearTimeout(timer);

    if (!res.ok) return null;
    const data = (await res.json()) as Array<{ lat?: string; lon?: string }>;
    if (data?.[0]?.lat && data?.[0]?.lon) {
      const lat = Number(data[0].lat);
      const lng = Number(data[0].lon);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        return { lat, lng };
      }
    }
  } catch {
    // Graceful degradation on network error / rate limit / timeout
  }
  return null;
}
