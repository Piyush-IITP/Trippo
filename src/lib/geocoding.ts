export interface Coordinates {
  lat: number;
  lng: number;
}

/**
 * Built-in deterministic coordinate dictionary for major Indian & global travel hubs
 * so maps render accurately even when Nominatim is offline or rate-limited.
 */
const KNOWN_PLACES: Record<string, Coordinates> = {
  delhi: { lat: 28.6139, lng: 77.209 },
  'new delhi': { lat: 28.6139, lng: 77.209 },
  jaipur: { lat: 26.9124, lng: 75.7873 },
  ajmer: { lat: 26.4499, lng: 74.6399 },
  pushkar: { lat: 26.4897, lng: 74.5511 },
  udaipur: { lat: 24.5854, lng: 73.7125 },
  jodhpur: { lat: 26.2389, lng: 73.0243 },
  jaisalmer: { lat: 26.9157, lng: 70.9083 },
  agra: { lat: 27.1767, lng: 78.0081 },
  mumbai: { lat: 19.076, lng: 72.8777 },
  pune: { lat: 18.5204, lng: 73.8567 },
  goa: { lat: 15.2993, lng: 74.124 },
  panaji: { lat: 15.4909, lng: 73.8278 },
  bengaluru: { lat: 12.9716, lng: 77.5946 },
  bangalore: { lat: 12.9716, lng: 77.5946 },
  hyderabad: { lat: 17.385, lng: 78.4867 },
  chennai: { lat: 13.0827, lng: 80.2707 },
  kolkata: { lat: 22.5726, lng: 88.3639 },
  patna: { lat: 25.5941, lng: 85.1376 },
  varanasi: { lat: 25.3176, lng: 82.9739 },
  rishikesh: { lat: 30.0869, lng: 78.2676 },
  haridwar: { lat: 29.9457, lng: 78.1642 },
  dehradun: { lat: 30.3165, lng: 78.0322 },
  manali: { lat: 32.2432, lng: 77.1892 },
  shimla: { lat: 31.1048, lng: 77.1734 },
  kasol: { lat: 32.01, lng: 77.315 },
  leh: { lat: 34.1526, lng: 77.5771 },
  chandigarh: { lat: 30.7333, lng: 76.7794 },
  amritsar: { lat: 31.634, lng: 74.8723 },
  kochi: { lat: 9.9312, lng: 76.2673 },
  munnar: { lat: 10.0889, lng: 77.0595 },
  alleppey: { lat: 9.4981, lng: 76.3388 },
  pondicherry: { lat: 11.9416, lng: 79.8083 },
  coorg: { lat: 12.3375, lng: 75.8069 },
  ooty: { lat: 11.4102, lng: 76.695 },
  darjeeling: { lat: 27.041, lng: 88.2663 },
  gangtok: { lat: 27.3314, lng: 88.6138 },
  shillong: { lat: 25.5788, lng: 91.8933 },
  guwahati: { lat: 26.1445, lng: 91.7362 },
  bangkok: { lat: 13.7563, lng: 100.5018 },
  phuket: { lat: 7.8804, lng: 98.3923 },
  dubai: { lat: 25.2048, lng: 55.2708 },
  singapore: { lat: 1.3521, lng: 103.8198 },
  london: { lat: 51.5072, lng: -0.1276 },
  paris: { lat: 48.8566, lng: 2.3522 },
  tokyo: { lat: 35.6762, lng: 139.6503 },
};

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
