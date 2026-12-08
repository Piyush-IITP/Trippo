import { describe, expect, it } from 'vitest';
import {
  estimateLegTravel,
  insertStopInRoute,
  removeStopFromRoute,
  reorderRouteStops,
  updateLegTravelMode,
} from './route';
import type { RouteStop } from './types';

function makeStop(
  id: string,
  name: string,
  stop_order: number,
  travel_mode_from_prev: RouteStop['travel_mode_from_prev']
): RouteStop {
  return {
    id,
    trip_id: 'trip-raj',
    name,
    stop_order,
    travel_mode_from_prev,
    arrival_at: null,
    departure_at: null,
    duration_hours: null,
    notes: null,
    lat: null,
    lng: null,
    updated_at: '2026-03-01T00:00:00.000Z',
  };
}

describe('Route Engine', () => {
  const initialStops: RouteStop[] = [
    makeStop('s0', 'Delhi', 0, null),
    makeStop('s1', 'Jaipur', 1, 'train'),
    makeStop('s2', 'Pushkar', 2, 'car'),
    makeStop('s3', 'Udaipur', 3, 'bus'),
  ];

  it('inserts Ajmer between Jaipur and Pushkar while keeping order and leg modes intact', () => {
    const updated = insertStopInRoute(initialStops, 1, {
      id: 's-ajmer',
      trip_id: 'trip-raj',
      name: 'Ajmer',
      travel_mode_from_prev: 'car',
      next_leg_mode: 'car',
    });

    expect(
      updated.map((s) => [s.stop_order, s.name, s.travel_mode_from_prev])
    ).toEqual([
      [0, 'Delhi', null],
      [1, 'Jaipur', 'train'],
      [2, 'Ajmer', 'car'],
      [3, 'Pushkar', 'car'],
      [4, 'Udaipur', 'bus'],
    ]);
  });

  it('updates travel mode for a specific leg without affecting other legs', () => {
    const updated = updateLegTravelMode(initialStops, 's2', 'train');
    expect(updated[2].travel_mode_from_prev).toBe('train');
    expect(updated[1].travel_mode_from_prev).toBe('train');
    expect(updated[3].travel_mode_from_prev).toBe('bus');
    expect(updated[0].travel_mode_from_prev).toBeNull();
  });

  it('reorders stops and guarantees origin always has null travel_mode_from_prev', () => {
    const reordered = reorderRouteStops(initialStops, ['s1', 's0', 's2', 's3']);
    expect(
      reordered.map((s) => [s.stop_order, s.id, s.travel_mode_from_prev])
    ).toEqual([
      [0, 's1', null],
      [1, 's0', 'car'],
      [2, 's2', 'car'],
      [3, 's3', 'bus'],
    ]);
  });

  it('removes a stop and re-indexes remaining stops cleanly', () => {
    const removed = removeStopFromRoute(initialStops, 's1');
    expect(removed.map((s) => [s.stop_order, s.name])).toEqual([
      [0, 'Delhi'],
      [1, 'Pushkar'],
      [2, 'Udaipur'],
    ]);
  });

  it('estimates deterministic distance and mode durations across car, train, and flight', () => {
    const delhi = { lat: 28.6139, lng: 77.209 };
    const jaipur = { lat: 26.9124, lng: 75.7873 };
    const mumbai = { lat: 19.076, lng: 72.8777 };

    const carEst = estimateLegTravel(delhi, jaipur, 'car');
    const trainEst = estimateLegTravel(delhi, jaipur, 'train');
    const flightEst = estimateLegTravel(delhi, mumbai, 'flight');

    expect(carEst).not.toBeNull();
    expect(trainEst).not.toBeNull();
    expect(flightEst).not.toBeNull();
    expect(trainEst!.durationMinutes).toBeLessThan(carEst!.durationMinutes);
    expect(flightEst!.durationMinutes).toBeGreaterThanOrEqual(120); // 2h airport overhead included
  });
});
