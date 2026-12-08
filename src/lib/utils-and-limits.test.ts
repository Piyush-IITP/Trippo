import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { getDefaultAvatarForName, PRESET_AVATARS } from './avatars';
import { createRajasthanDemoBundle } from './demo-data';
import {
  buildUpiUri,
  buildWhatsAppSummary,
  formatMoney,
  toDatetimeLocalValue,
} from './format';
import {
  geocodeStopName,
  lookupFallbackCoords,
  registerKnownPlace,
  suggestLocalPlaces,
} from './geocoding';
import { logger } from './logger';
import { parseExpenseDeterministic } from './nl-parser';
import { checkRateLimit, getClientIp } from './rate-limit';
import {
  applyTheme,
  getSavedNotificationPref,
  getSavedTheme,
  saveNotificationPref,
  subscribeTheme,
} from './theme';
import type { TripMember } from './types';
import { useDebouncedValue } from './use-debounced-value';

const SAMPLE_MEMBERS: TripMember[] = [
  {
    id: 'm1',
    trip_id: 't1',
    user_id: null,
    display_name: 'Aman',
    email: null,
    upi_id: 'aman@okaxis',
    role: 'admin',
    joined_at: '2026-03-01T08:00:00.000Z',
    left_at: null,
    is_active: true,
  },
  {
    id: 'm2',
    trip_id: 't1',
    user_id: null,
    display_name: 'Riya',
    email: null,
    upi_id: null,
    role: 'member',
    joined_at: '2026-03-01T08:00:00.000Z',
    left_at: null,
    is_active: true,
  },
];

describe('Rate Limiter & IP Helper', () => {
  it('extracts client IP from proxy headers cleanly', () => {
    const req1 = new Request('https://example.com', {
      headers: { 'x-forwarded-for': '203.0.113.9, 10.0.0.1' },
    });
    expect(getClientIp(req1)).toBe('203.0.113.9');

    const req2 = new Request('https://example.com', {
      headers: { 'x-real-ip': '198.51.100.4' },
    });
    expect(getClientIp(req2)).toBe('198.51.100.4');
  });

  it('enforces maxRequests and resets after window expiration', () => {
    vi.useFakeTimers();
    const key = `test-bucket-${Math.random()}`;
    expect(checkRateLimit(key, 2, 1000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 1000).allowed).toBe(true);
    const blocked = checkRateLimit(key, 2, 1000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThanOrEqual(1);

    vi.advanceTimersByTime(1100);
    expect(checkRateLimit(key, 2, 1000).allowed).toBe(true);
    vi.useRealTimers();
  });
});

describe('Natural-Language Expense Parser', () => {
  it('detects payer, fixed cost, category, and subset participants', () => {
    const parsed = parseExpenseDeterministic(
      'Aman paid ₹9,000 for Jaipur Hotel fixed cost between Aman and Riya',
      SAMPLE_MEMBERS
    );
    expect(parsed.amountMinor).toBe(900_000);
    expect(parsed.paidByMemberId).toBe('m1');
    expect(parsed.category).toBe('stay');
    expect(parsed.isFixedCost).toBe(true);
    expect(parsed.participantIds).toEqual(['m1', 'm2']);
    expect(parsed.source).toBe('regex');
  });

  it('handles missing payer/amount gracefully without throwing', () => {
    const parsed = parseExpenseDeterministic('misc snacks', SAMPLE_MEMBERS);
    expect(parsed.amountMinor).toBeNull();
    expect(parsed.paidByMemberId).toBeNull();
    expect(parsed.category).toBe('food');
  });
});

describe('Geocoding, Theme, Logger, Formatting & Debounce Hook', () => {
  it('resolves known travel hubs deterministically and degrades cleanly on network failure', async () => {
    expect(lookupFallbackCoords('Jaipur')?.lat).toBeCloseTo(26.91, 1);
    expect(lookupFallbackCoords('New Delhi City')).not.toBeNull();
    expect(lookupFallbackCoords('AtlantisUnknownCity')).toBeNull();

    const localPopular = suggestLocalPlaces('');
    expect(localPopular.length).toBeGreaterThan(0);
    expect(suggestLocalPlaces('jai').map((p) => p.name)).toContain('Jaipur');
    expect(suggestLocalPlaces('raj').length).toBeGreaterThan(0);

    registerKnownPlace('Hampi Ruins', { lat: 15.335, lng: 76.46 });
    expect(lookupFallbackCoords('Hampi Ruins')).toEqual({
      lat: 15.335,
      lng: 76.46,
    });

    expect(await geocodeStopName('   ')).toBeNull();
    expect((await geocodeStopName('Ajmer'))?.lng).toBeCloseTo(74.64, 1);

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify([{ lat: '26.2389', lon: '73.0243' }]), {
        status: 200,
      })
    );
    expect(await geocodeStopName('CustomTown123')).toEqual({
      lat: 26.2389,
      lng: 73.0243,
    });
    fetchSpy.mockRejectedValueOnce(new Error('offline'));
    expect(await geocodeStopName('OfflinePlaceXYZ')).toBeNull();
    fetchSpy.mockRestore();
  });

  it('persists and broadcasts theme & notification preferences', () => {
    const onTheme = vi.fn();
    const unsub = subscribeTheme(onTheme);
    applyTheme('dark');
    expect(getSavedTheme()).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(onTheme).toHaveBeenCalledWith('dark');

    applyTheme('light');
    expect(getSavedTheme()).toBe('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    unsub();

    saveNotificationPref('mute');
    expect(getSavedNotificationPref()).toBe('mute');
    saveNotificationPref('allow');
    expect(getSavedNotificationPref()).toBe('allow');
  });

  it('builds valid UPI URIs, WhatsApp summaries, avatars, logger output, and debounced values', () => {
    expect(PRESET_AVATARS).toHaveLength(12);
    expect(PRESET_AVATARS).toContain(getDefaultAvatarForName('Priyanshu'));

    expect(formatMoney(125000, 'INR', { showSign: true })).toContain('+');
    expect(formatMoney(-125000, 'INR', { showSign: true })).toContain('-');
    expect(toDatetimeLocalValue('2026-03-04T09:00:00.000Z')).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/
    );

    const upi = buildUpiUri({
      upiId: 'aman@okaxis',
      payeeName: 'Aman',
      amountMinor: 540000,
      tripName: 'Rajasthan',
    });
    expect(upi).toContain('upi://pay?');
    expect(upi).toContain('am=5400.00');

    const demo = createRajasthanDemoBundle();
    const summary = buildWhatsAppSummary({
      trip: demo.trip,
      members: demo.members,
      totalMinor: 1610000,
      settlements: [
        {
          fromMemberId: demo.members[1].id,
          toMemberId: demo.members[0].id,
          amountMinor: 540000,
        },
      ],
      perPersonAverageMinor: 402500,
    });
    expect(summary).toContain('Simplified Settlement Plan');
    expect(
      buildWhatsAppSummary({
        trip: demo.trip,
        members: demo.members,
        totalMinor: 0,
        settlements: [],
        perPersonAverageMinor: 0,
      })
    ).toContain('Zero transfers needed');

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    logger.warn('test-warn', { code: 1 });
    logger.error('test-err', new Error('safe msg'));
    expect(errSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
    errSpy.mockRestore();

    vi.useFakeTimers();
    const { result, rerender } = renderHook(
      ({ val }) => useDebouncedValue(val, 150),
      { initialProps: { val: 'Delhi' } }
    );
    expect(result.current).toBe('Delhi');
    rerender({ val: 'Jaipur' });
    expect(result.current).toBe('Delhi');
    act(() => {
      vi.advanceTimersByTime(160);
    });
    expect(result.current).toBe('Jaipur');
    vi.useRealTimers();
  });
});
