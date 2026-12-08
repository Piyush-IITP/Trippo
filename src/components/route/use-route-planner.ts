'use client';

import { type DragEndEvent } from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import * as React from 'react';
import { toast } from 'sonner';
import { TRAVEL_MODE_META, toDatetimeLocalValue } from '@/lib/format';
import {
  deleteRouteStop,
  insertRouteStop,
  reorderStops,
  updateRouteStop,
} from '@/lib/trip-store';
import type { RouteStop, TravelMode } from '@/lib/types';

interface UseRoutePlannerParams {
  tripId: string;
  stops: RouteStop[];
  actorName: string;
  onChanged: () => void;
}

/**
 * Manages route stop ordering (drag/keyboard reorder), leg travel mode changes,
 * and insert/edit modal state with persisted Supabase or local mutations.
 */
export function useRoutePlanner({
  tripId,
  stops,
  actorName,
  onChanged,
}: UseRoutePlannerParams) {
  const [orderedStops, setOrderedStops] = React.useState<RouteStop[]>(stops);

  // Insert / Add Stop Modal state
  const [insertAfterOrder, setInsertAfterOrder] = React.useState<number | null>(
    null
  );
  const [newStopName, setNewStopName] = React.useState('');
  const [newIncomingMode, setNewIncomingMode] =
    React.useState<TravelMode>('car');
  const [newNextMode, setNewNextMode] = React.useState<TravelMode>('car');
  const [newArrival, setNewArrival] = React.useState('');
  const [newDeparture, setNewDeparture] = React.useState('');
  const [newDuration, setNewDuration] = React.useState('');
  const [newNotes, setNewNotes] = React.useState('');

  // Edit Stop Modal state
  const [editingStop, setEditingStop] = React.useState<RouteStop | null>(null);
  const [editName, setEditName] = React.useState('');
  const [editArrival, setEditArrival] = React.useState('');
  const [editDeparture, setEditDeparture] = React.useState('');
  const [editDuration, setEditDuration] = React.useState('');
  const [editNotes, setEditNotes] = React.useState('');

  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    setOrderedStops(stops);
  }, [stops]);

  async function persistNewOrder(nextList: RouteStop[]) {
    setOrderedStops(nextList);
    try {
      await reorderStops(
        tripId,
        nextList.map((s) => s.id),
        actorName
      );
      toast.success('Route order updated');
      onChanged();
    } catch (err) {
      setOrderedStops(stops);
      toast.error(err instanceof Error ? err.message : 'Reorder failed');
    }
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = orderedStops.findIndex((s) => s.id === active.id);
    const newIndex = orderedStops.findIndex((s) => s.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;

    const reordered = arrayMove(orderedStops, oldIndex, newIndex).map(
      (s, idx) => ({
        ...s,
        stop_order: idx,
        travel_mode_from_prev:
          idx === 0 ? null : (s.travel_mode_from_prev ?? 'car'),
      })
    );
    void persistNewOrder(reordered);
  }

  function handleMoveButton(index: number, direction: 'up' | 'down') {
    const target = direction === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= orderedStops.length) return;
    const reordered = arrayMove(orderedStops, index, target).map((s, idx) => ({
      ...s,
      stop_order: idx,
      travel_mode_from_prev:
        idx === 0 ? null : (s.travel_mode_from_prev ?? 'car'),
    }));
    void persistNewOrder(reordered);
  }

  async function handleChangeLegMode(stop: RouteStop, nextMode: TravelMode) {
    try {
      await updateRouteStop(
        tripId,
        stop.id,
        { travel_mode_from_prev: nextMode },
        actorName,
        `Changed travel mode to ${stop.name} → ${TRAVEL_MODE_META[nextMode].label}`
      );
      toast.success(`Leg mode updated to ${TRAVEL_MODE_META[nextMode].label}`);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update mode');
    }
  }

  function openInsertModal(afterOrder: number) {
    const nextStop = orderedStops.find((s) => s.stop_order === afterOrder + 1);
    setInsertAfterOrder(afterOrder);
    setNewStopName('');
    setNewIncomingMode(nextStop?.travel_mode_from_prev ?? 'car');
    setNewNextMode(nextStop?.travel_mode_from_prev ?? 'car');
    setNewArrival('');
    setNewDeparture('');
    setNewDuration('');
    setNewNotes('');
  }

  async function handleInsertSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (insertAfterOrder === null || !newStopName.trim()) {
      toast.error('Please enter a stop name');
      return;
    }

    setSaving(true);
    try {
      const hasNextStop = insertAfterOrder < orderedStops.length - 1;
      await insertRouteStop(
        tripId,
        {
          name: newStopName.trim(),
          afterOrder: insertAfterOrder,
          travelModeFromPrev: newIncomingMode,
          nextLegMode: hasNextStop ? newNextMode : undefined,
          arrivalAt: newArrival ? new Date(newArrival).toISOString() : null,
          departureAt: newDeparture
            ? new Date(newDeparture).toISOString()
            : null,
          durationHours: newDuration ? Number(newDuration) : null,
          notes: newNotes.trim() || null,
        },
        actorName
      );
      toast.success(`Inserted "${newStopName.trim()}" into route!`);
      setInsertAfterOrder(null);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to insert stop');
    } finally {
      setSaving(false);
    }
  }

  function openEditModal(stop: RouteStop) {
    setEditingStop(stop);
    setEditName(stop.name);
    setEditArrival(toDatetimeLocalValue(stop.arrival_at));
    setEditDeparture(toDatetimeLocalValue(stop.departure_at));
    setEditDuration(
      stop.duration_hours !== null ? String(stop.duration_hours) : ''
    );
    setEditNotes(stop.notes ?? '');
  }

  async function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingStop || !editName.trim()) return;
    setSaving(true);
    try {
      await updateRouteStop(
        tripId,
        editingStop.id,
        {
          name: editName.trim(),
          arrival_at: editArrival ? new Date(editArrival).toISOString() : null,
          departure_at: editDeparture
            ? new Date(editDeparture).toISOString()
            : null,
          duration_hours: editDuration ? Number(editDuration) : null,
          notes: editNotes.trim() || null,
        },
        actorName,
        `Updated details for stop "${editName.trim()}"`
      );
      toast.success(`Saved changes to ${editName.trim()}`);
      setEditingStop(null);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update stop');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteStop(stop: RouteStop) {
    if (orderedStops.length <= 2) {
      toast.error('A trip needs at least an origin and a destination');
      return;
    }
    try {
      await deleteRouteStop(tripId, stop.id, actorName);
      toast.success(`Removed "${stop.name}" from route`);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete stop');
    }
  }

  const prevStopName =
    insertAfterOrder !== null
      ? orderedStops.find((s) => s.stop_order === insertAfterOrder)?.name
      : undefined;
  const nextStopName =
    insertAfterOrder !== null
      ? orderedStops.find((s) => s.stop_order === insertAfterOrder + 1)?.name
      : undefined;

  return {
    orderedStops,
    insertAfterOrder,
    setInsertAfterOrder,
    newStopName,
    setNewStopName,
    newIncomingMode,
    setNewIncomingMode,
    newNextMode,
    setNewNextMode,
    newArrival,
    setNewArrival,
    newDeparture,
    setNewDeparture,
    newDuration,
    setNewDuration,
    newNotes,
    setNewNotes,
    editingStop,
    setEditingStop,
    editName,
    setEditName,
    editArrival,
    setEditArrival,
    editDeparture,
    setEditDeparture,
    editDuration,
    setEditDuration,
    editNotes,
    setEditNotes,
    saving,
    prevStopName,
    nextStopName,
    handleDragEnd,
    handleMoveButton,
    handleChangeLegMode,
    openInsertModal,
    handleInsertSubmit,
    openEditModal,
    handleEditSubmit,
    handleDeleteStop,
  };
}
