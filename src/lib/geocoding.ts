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

interface PlaceSeed {
  name: string;
  region: string;
  lat: number;
  lng: number;
  aliases?: string[];
}

/**
 * Curated travel hubs with exact coordinates and region labels for instant
 * offline/zero-latency location suggestions and fallback map geocoding.
 */
const POPULAR_PLACES: PlaceSeed[] = [
  {
    name: 'Delhi',
    region: 'Delhi, India',
    lat: 28.6139,
    lng: 77.209,
    aliases: ['new delhi', 'ncr'],
  },
  {
    name: 'Jaipur',
    region: 'Rajasthan, India',
    lat: 26.9124,
    lng: 75.7873,
    aliases: ['pink city'],
  },
  { name: 'Ajmer', region: 'Rajasthan, India', lat: 26.4499, lng: 74.6399 },
  { name: 'Pushkar', region: 'Rajasthan, India', lat: 26.4897, lng: 74.5511 },
  { name: 'Udaipur', region: 'Rajasthan, India', lat: 24.5854, lng: 73.7125 },
  { name: 'Jodhpur', region: 'Rajasthan, India', lat: 26.2389, lng: 73.0243 },
  { name: 'Jaisalmer', region: 'Rajasthan, India', lat: 26.9157, lng: 70.9083 },
  { name: 'Bikaner', region: 'Rajasthan, India', lat: 28.0229, lng: 73.3119 },
  { name: 'Mount Abu', region: 'Rajasthan, India', lat: 24.5926, lng: 72.7156 },
  { name: 'Agra', region: 'Uttar Pradesh, India', lat: 27.1767, lng: 78.0081 },
  {
    name: 'Mumbai',
    region: 'Maharashtra, India',
    lat: 19.076,
    lng: 72.8777,
    aliases: ['bombay'],
  },
  { name: 'Pune', region: 'Maharashtra, India', lat: 18.5204, lng: 73.8567 },
  {
    name: 'Lonavala',
    region: 'Maharashtra, India',
    lat: 18.7557,
    lng: 73.4091,
  },
  {
    name: 'Mahabaleshwar',
    region: 'Maharashtra, India',
    lat: 17.9307,
    lng: 73.6477,
  },
  {
    name: 'Goa',
    region: 'Goa, India',
    lat: 15.2993,
    lng: 74.124,
    aliases: ['panaji', 'baga', 'calangute'],
  },
  { name: 'Panaji', region: 'Goa, India', lat: 15.4909, lng: 73.8278 },
  {
    name: 'Bengaluru',
    region: 'Karnataka, India',
    lat: 12.9716,
    lng: 77.5946,
    aliases: ['bangalore'],
  },
  {
    name: 'Coorg',
    region: 'Karnataka, India',
    lat: 12.3375,
    lng: 75.8069,
    aliases: ['madikeri', 'kodagu'],
  },
  {
    name: 'Mysuru',
    region: 'Karnataka, India',
    lat: 12.2958,
    lng: 76.6394,
    aliases: ['mysore'],
  },
  { name: 'Hampi', region: 'Karnataka, India', lat: 15.335, lng: 76.46 },
  { name: 'Gokarna', region: 'Karnataka, India', lat: 14.5479, lng: 74.3188 },
  { name: 'Hyderabad', region: 'Telangana, India', lat: 17.385, lng: 78.4867 },
  { name: 'Chennai', region: 'Tamil Nadu, India', lat: 13.0827, lng: 80.2707 },
  { name: 'Ooty', region: 'Tamil Nadu, India', lat: 11.4102, lng: 76.695 },
  {
    name: 'Kodaikanal',
    region: 'Tamil Nadu, India',
    lat: 10.2381,
    lng: 77.4892,
  },
  {
    name: 'Pondicherry',
    region: 'Puducherry, India',
    lat: 11.9416,
    lng: 79.8083,
    aliases: ['puducherry'],
  },
  { name: 'Kolkata', region: 'West Bengal, India', lat: 22.5726, lng: 88.3639 },
  {
    name: 'Darjeeling',
    region: 'West Bengal, India',
    lat: 27.041,
    lng: 88.2663,
  },
  { name: 'Patna', region: 'Bihar, India', lat: 25.5941, lng: 85.1376 },
  {
    name: 'Varanasi',
    region: 'Uttar Pradesh, India',
    lat: 25.3176,
    lng: 82.9739,
    aliases: ['banaras', 'kashi'],
  },
  {
    name: 'Rishikesh',
    region: 'Uttarakhand, India',
    lat: 30.0869,
    lng: 78.2676,
  },
  {
    name: 'Haridwar',
    region: 'Uttarakhand, India',
    lat: 29.9457,
    lng: 78.1642,
  },
  {
    name: 'Dehradun',
    region: 'Uttarakhand, India',
    lat: 30.3165,
    lng: 78.0322,
  },
  {
    name: 'Mussoorie',
    region: 'Uttarakhand, India',
    lat: 30.4598,
    lng: 78.0644,
  },
  {
    name: 'Nainital',
    region: 'Uttarakhand, India',
    lat: 29.3919,
    lng: 79.4542,
  },
  {
    name: 'Manali',
    region: 'Himachal Pradesh, India',
    lat: 32.2432,
    lng: 77.1892,
  },
  {
    name: 'Shimla',
    region: 'Himachal Pradesh, India',
    lat: 31.1048,
    lng: 77.1734,
  },
  { name: 'Kasol', region: 'Himachal Pradesh, India', lat: 32.01, lng: 77.315 },
  {
    name: 'Spiti Valley',
    region: 'Himachal Pradesh, India',
    lat: 32.2461,
    lng: 78.0349,
    aliases: ['kaza', 'spiti'],
  },
  {
    name: 'Dharamshala',
    region: 'Himachal Pradesh, India',
    lat: 32.219,
    lng: 76.3234,
    aliases: ['mcleodganj', 'mcleod ganj'],
  },
  {
    name: 'Leh',
    region: 'Ladakh, India',
    lat: 34.1526,
    lng: 77.5771,
    aliases: ['ladakh'],
  },
  {
    name: 'Srinagar',
    region: 'Jammu & Kashmir, India',
    lat: 34.0837,
    lng: 74.7973,
  },
  {
    name: 'Chandigarh',
    region: 'Chandigarh, India',
    lat: 30.7333,
    lng: 76.7794,
  },
  { name: 'Amritsar', region: 'Punjab, India', lat: 31.634, lng: 74.8723 },
  {
    name: 'Kochi',
    region: 'Kerala, India',
    lat: 9.9312,
    lng: 76.2673,
    aliases: ['cochin'],
  },
  { name: 'Munnar', region: 'Kerala, India', lat: 10.0889, lng: 77.0595 },
  {
    name: 'Alleppey',
    region: 'Kerala, India',
    lat: 9.4981,
    lng: 76.3388,
    aliases: ['alappuzha'],
  },
  { name: 'Gangtok', region: 'Sikkim, India', lat: 27.3314, lng: 88.6138 },
  { name: 'Shillong', region: 'Meghalaya, India', lat: 25.5788, lng: 91.8933 },
  { name: 'Guwahati', region: 'Assam, India', lat: 26.1445, lng: 91.7362 },
  { name: 'Bangkok', region: 'Thailand', lat: 13.7563, lng: 100.5018 },
  { name: 'Phuket', region: 'Thailand', lat: 7.8804, lng: 98.3923 },
  { name: 'Dubai', region: 'United Arab Emirates', lat: 25.2048, lng: 55.2708 },
  { name: 'Singapore', region: 'Singapore', lat: 1.3521, lng: 103.8198 },
  {
    name: 'Bali',
    region: 'Indonesia',
    lat: -8.3405,
    lng: 115.092,
    aliases: ['denpasar', 'ubud'],
  },
  { name: 'Kathmandu', region: 'Nepal', lat: 27.7172, lng: 85.324 },
  { name: 'London', region: 'United Kingdom', lat: 51.5072, lng: -0.1276 },
  { name: 'Paris', region: 'France', lat: 48.8566, lng: 2.3522 },
  { name: 'Tokyo', region: 'Japan', lat: 35.6762, lng: 139.6503 },
];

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

/**
 * Returns instant location suggestions from the curated hub list, ranking prefix matches first.
 */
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
