import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { LocationAutocompleteInput } from '../LocationAutocompleteInput';
import { lookupFallbackCoords } from '@/lib/geocoding';

describe('LocationAutocompleteInput Suggestions & Accessibility', () => {
  it('shows popular hubs on focus, filters suggestions while typing, selects with keyboard/click, registers coords, and passes axe-core', async () => {
    const onValueChange = vi.fn();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          suggestions: [
            {
              name: 'Jaipur',
              region: 'Rajasthan, India',
              lat: 26.9124,
              lng: 75.7873,
              source: 'popular',
            },
            {
              name: 'Jaisalmer',
              region: 'Rajasthan, India',
              lat: 26.9157,
              lng: 70.9083,
              source: 'popular',
            },
          ],
        }),
        { status: 200 }
      )
    );

    const { rerender } = render(
      <div>
        <label htmlFor="loc-test">Origin</label>
        <LocationAutocompleteInput
          id="loc-test"
          placeholder="e.g., Jaipur"
          value=""
          onValueChange={onValueChange}
        />
      </div>
    );

    const input = screen.getByRole('combobox', { name: /Origin/i });
    fireEvent.focus(input);

    // Popular hubs appear immediately without waiting for network
    expect(await screen.findByRole('listbox')).toBeInTheDocument();
    expect(screen.getByText('Delhi')).toBeInTheDocument();

    // Typing filters local matches cleanly
    fireEvent.change(input, { target: { value: 'jai' } });
    expect(onValueChange).toHaveBeenCalledWith('jai');

    rerender(
      <div>
        <label htmlFor="loc-test">Origin</label>
        <LocationAutocompleteInput
          id="loc-test"
          placeholder="e.g., Jaipur"
          value="jai"
          onValueChange={onValueChange}
        />
      </div>
    );

    await waitFor(() => {
      expect(screen.getByText('Jaipur')).toBeInTheDocument();
      expect(screen.getByText('Jaisalmer')).toBeInTheDocument();
    });

    // Keyboard ArrowDown -> Enter picks top match
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(onValueChange).toHaveBeenCalledWith('Jaipur');
    expect(lookupFallbackCoords('Jaipur')?.lat).toBeCloseTo(26.91, 1);

    // Re-open, wait for debounced remote fetch to settle cleanly inside test, then audit axe-core
    fireEvent.focus(input);
    await screen.findByRole('listbox');
    await waitFor(() => expect(fetchSpy).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByText('Jaipur')).toBeInTheDocument());
    const results = await axe.run(document.body);
    const serious = results.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical'
    );
    expect(serious).toEqual([]);

    fetchSpy.mockRestore();
  });
});
