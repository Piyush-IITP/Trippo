import { DndContext } from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { fireEvent, render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { LiveBalancesBar } from '../expenses/LiveBalancesBar';
import { StopCard } from '../route/StopCard';
import { createRajasthanDemoBundle } from '@/lib/demo-data';

describe('Route Stop List & Live Balances Accessibility', () => {
  it('supports keyboard Move Stop Up / Move Stop Down buttons and has zero serious axe-core violations', async () => {
    const bundle = createRajasthanDemoBundle();
    const onMove = vi.fn();
    const onEdit = vi.fn();
    const onDelete = vi.fn();

    const { container } = render(
      <DndContext>
        <SortableContext
          items={bundle.stops.map((s) => s.id)}
          strategy={verticalListSortingStrategy}
        >
          {bundle.stops.map((stop, idx) => (
            <StopCard
              key={stop.id}
              stop={stop}
              index={idx}
              totalStops={bundle.stops.length}
              onEdit={onEdit}
              onDelete={onDelete}
              onMove={onMove}
            />
          ))}
        </SortableContext>
      </DndContext>
    );

    const moveUpButtons = screen.getAllByRole('button', {
      name: /Move stop up/i,
    });
    const moveDownButtons = screen.getAllByRole('button', {
      name: /Move stop down/i,
    });

    // Origin cannot move up; Destination cannot move down
    expect((moveUpButtons[0] as HTMLButtonElement).disabled).toBe(true);
    expect(
      (moveDownButtons[bundle.stops.length - 1] as HTMLButtonElement).disabled
    ).toBe(true);

    // Click Move Stop Up on 2nd stop (Jaipur -> index 1)
    fireEvent.click(moveUpButtons[1]);
    expect(onMove).toHaveBeenCalledWith(1, 'up');

    const results = await axe.run(container);
    const serious = results.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical'
    );
    expect(serious).toEqual([]);
  });

  it('displays non-color +/- status signs on LiveBalancesBar and passes axe-core', async () => {
    const bundle = createRajasthanDemoBundle();
    const { container } = render(
      <LiveBalancesBar
        trip={bundle.trip}
        members={bundle.members}
        expenses={bundle.expenses}
        activeMemberId={bundle.members[0].id}
      />
    );

    // Check explicit signed balance text & status cues exist alongside color
    expect(container.textContent).toMatch(/Owed|Owes|Settled/i);
    expect(container.textContent).toMatch(/[+-]/);

    const results = await axe.run(container);
    const serious = results.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical'
    );
    expect(serious).toEqual([]);
  });
});
