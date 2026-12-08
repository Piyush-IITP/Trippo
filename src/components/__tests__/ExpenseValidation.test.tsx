import { fireEvent, render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { AddExpenseModal } from '../expenses/AddExpenseModal';
import type { Trip, TripMember } from '@/lib/types';

vi.mock('@/lib/trip-store', () => ({
  upsertExpense: vi.fn().mockResolvedValue({}),
}));

const TRIP: Trip = {
  id: 'trip-raj',
  name: 'Royal Rajasthan',
  origin: 'Delhi',
  destination: 'Udaipur',
  start_date: '2026-03-01',
  end_date: '2026-03-06',
  base_currency: 'INR',
  timezone: 'Asia/Kolkata',
  join_code: 'RAJASTHAN6',
  status: 'active',
  is_demo: false,
  created_by: null,
  created_at: '2026-03-01T00:00:00.000Z',
  updated_at: '2026-03-01T00:00:00.000Z',
};

const MEMBERS: TripMember[] = [
  {
    id: 'aman',
    trip_id: 'trip-raj',
    user_id: null,
    display_name: 'Aman',
    email: null,
    upi_id: 'aman@okaxis',
    role: 'admin',
    joined_at: '2026-03-01T08:00:00+05:30',
    left_at: null,
    is_active: true,
  },
  {
    id: 'riya',
    trip_id: 'trip-raj',
    user_id: null,
    display_name: 'Riya',
    email: null,
    upi_id: null,
    role: 'member',
    joined_at: '2026-03-01T08:00:00+05:30',
    left_at: null,
    is_active: true,
  },
  {
    id: 'neha',
    trip_id: 'trip-raj',
    user_id: null,
    display_name: 'Neha',
    email: null,
    upi_id: null,
    role: 'member',
    joined_at: '2026-03-04T09:00:00+05:30',
    left_at: null,
    is_active: true,
  },
];

describe('AddExpenseModal Validation & Late-Joiner Controls', () => {
  it('disables late joiner outside window, allows Admin Override, validates exact split sum, and passes axe-core', async () => {
    const onClose = vi.fn();
    const onSaved = vi.fn();

    render(
      <AddExpenseModal
        open={true}
        onClose={onClose}
        trip={TRIP}
        members={MEMBERS}
        activeMember={MEMBERS[0]}
        isAdmin={true}
        onSaved={onSaved}
      />
    );

    // Date defaults to Day 2 (2026-03-02) inside form — change explicitly to Day 2
    const dateInput = screen.getByLabelText(/Expense Date & Time/i);
    fireEvent.change(dateInput, { target: { value: '2026-03-02T20:00' } });

    const titleInput = screen.getByLabelText(/Description \*/i);
    fireEvent.change(titleInput, { target: { value: 'Jaipur Dinner' } });

    const amountInput = screen.getByLabelText(/Amount \(/i);
    fireEvent.change(amountInput, { target: { value: '1000' } });

    // Neha joined Day 4 -> disabled for Day 2 expense unless Admin Override is enabled
    const checkboxes = screen.getAllByRole('checkbox');
    const nehaCheckbox = checkboxes.find((cb) =>
      cb.closest('label')?.textContent?.includes('Neha')
    ) as HTMLInputElement;
    expect(nehaCheckbox).toBeDefined();
    expect(nehaCheckbox.disabled).toBe(true);

    // Enable Admin Override
    const overrideToggle = screen.getByRole('checkbox', {
      name: /Admin Override/i,
    });
    fireEvent.click(overrideToggle);
    expect(nehaCheckbox.disabled).toBe(false);

    // Switch to Exact split and create a deliberate mismatch -> button disabled & alert shown
    fireEvent.click(screen.getByRole('button', { name: 'exact' }));
    const amanExact = screen.getByLabelText(/Aman exact amount/i);
    fireEvent.change(amanExact, { target: { value: '100' } });

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Exact shares must sum to');

    const submitBtn = screen.getByRole('button', { name: /Add Expense/i });
    expect((submitBtn as HTMLButtonElement).disabled).toBe(true);

    // Fix exact amounts so sum == 1000 -> submit enabled
    const riyaExact = screen.getByLabelText(/Riya exact amount/i);
    fireEvent.change(riyaExact, { target: { value: '900' } });
    expect((submitBtn as HTMLButtonElement).disabled).toBe(false);

    // Run axe-core WCAG check on the portal document body
    const results = await axe.run(document.body);
    const serious = results.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical'
    );
    expect(serious).toEqual([]);
  });
});
