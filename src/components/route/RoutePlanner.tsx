'use client';

import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { MapPin, Plus } from 'lucide-react';
import * as React from 'react';
import { toast } from 'sonner';
import { TRAVEL_MODE_META, toDatetimeLocalValue } from '@/lib/format';
import { estimateLegTravel } from '@/lib/route';
import {
  deleteRouteStop,
  insertRouteStop,
  reorderStops,
  updateRouteStop,
} from '@/lib/trip-store';
import type { RouteStop, TravelMode, Trip } from '@/lib/types';
import { LocationAutocompleteInput } from '../LocationAutocompleteInput';
import { Button } from '../ui/button';
import { Modal } from '../ui/dialog';
import { Input, Select, Textarea } from '../ui/input';
import { RouteMap } from './RouteMap';
import { StopCard } from './StopCard';
import { TravelModeConnector } from './TravelModeConnector';

interface RoutePlannerProps {
  trip: Trip;
  stops: RouteStop[];
  actorName: string;
  onChanged: () => void;
}

export function RoutePlanner({
  trip,
  stops,
  actorName,
  onChanged,
}: RoutePlannerProps) {
  const isClosed = trip.status === 'closed';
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

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  async function persistNewOrder(nextList: RouteStop[]) {
    setOrderedStops(nextList);
    try {
      await reorderStops(
        trip.id,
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
        trip.id,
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
        trip.id,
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
        trip.id,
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
      await deleteRouteStop(trip.id, stop.id, actorName);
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

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Timeline */}
      <div className="space-y-4 lg:col-span-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-y border-white/15 bg-black/45 p-4 backdrop-blur-2xl">
          <div>
            <h3 className="text-base font-bold text-white">
              Multi-Stop Route ({orderedStops.length} stops)
            </h3>
            <p className="text-xs text-white/60">
              Drag stops to reorder, insert detours between legs, or switch
              transport modes.
            </p>
          </div>
          {!isClosed && (
            <Button
              size="sm"
              onClick={() => openInsertModal(orderedStops.length - 1)}
            >
              <Plus className="h-4 w-4" />
              Add Stop
            </Button>
          )}
        </div>

        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={orderedStops.map((s) => s.id)}
            strategy={verticalListSortingStrategy}
          >
            <div>
              {orderedStops.map((stop, idx) => (
                <React.Fragment key={stop.id}>
                  {idx > 0 && (
                    <TravelModeConnector
                      mode={stop.travel_mode_from_prev ?? 'car'}
                      estimate={estimateLegTravel(
                        orderedStops[idx - 1],
                        stop,
                        stop.travel_mode_from_prev ?? 'car'
                      )}
                      disabled={isClosed}
                      onChangeMode={(mode) => handleChangeLegMode(stop, mode)}
                      onInsertStopBetween={() =>
                        openInsertModal(stop.stop_order - 1)
                      }
                    />
                  )}
                  <StopCard
                    stop={stop}
                    index={idx}
                    totalStops={orderedStops.length}
                    disabled={isClosed}
                    onEdit={openEditModal}
                    onDelete={handleDeleteStop}
                    onMove={handleMoveButton}
                  />
                </React.Fragment>
              ))}
            </div>
          </SortableContext>
        </DndContext>
      </div>

      {/* Right: Interactive Map */}
      <div className="lg:col-span-6">
        <div className="lg:sticky lg:top-20 space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-white">
              <MapPin className="h-4 w-4 text-emerald-300" />
              Live Multi-Modal Route Map
            </span>
            <span className="text-xs text-white/60">
              {orderedStops.filter((s) => s.lat !== null).length}/
              {orderedStops.length} stops mapped
            </span>
          </div>
          <RouteMap stops={orderedStops} />
        </div>
      </div>

      {/* Insert Stop Modal */}
      <Modal
        open={insertAfterOrder !== null}
        onClose={() => setInsertAfterOrder(null)}
        title={
          nextStopName
            ? `Insert Stop Between ${prevStopName} & ${nextStopName}`
            : `Add Stop After ${prevStopName ?? 'Route'}`
        }
        description="Stop order and connecting travel legs update atomically for everyone."
      >
        <form onSubmit={handleInsertSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="stop-insert-name"
              className="mb-1 block text-xs font-semibold text-white/75"
            >
              City / Stop Name *
            </label>
            <LocationAutocompleteInput
              id="stop-insert-name"
              required
              placeholder="e.g., Ajmer"
              value={newStopName}
              onValueChange={setNewStopName}
            />
          </div>

          <div
            className={`grid gap-3 ${
              nextStopName ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            <div>
              <label
                htmlFor="stop-insert-incoming-mode"
                className="mb-1 block text-xs font-semibold text-white/75"
              >
                Travel Mode ({prevStopName} → New Stop)
              </label>
              <Select
                id="stop-insert-incoming-mode"
                value={newIncomingMode}
                onChange={(e) =>
                  setNewIncomingMode(e.target.value as TravelMode)
                }
              >
                {Object.entries(TRAVEL_MODE_META).map(([k, meta]) => (
                  <option key={k} value={k}>
                    {meta.label}
                  </option>
                ))}
              </Select>
            </div>

            {nextStopName && (
              <div>
                <label
                  htmlFor="stop-insert-next-mode"
                  className="mb-1 block text-xs font-semibold text-white/75"
                >
                  Next Leg Mode (New Stop → {nextStopName})
                </label>
                <Select
                  id="stop-insert-next-mode"
                  value={newNextMode}
                  onChange={(e) => setNewNextMode(e.target.value as TravelMode)}
                >
                  {Object.entries(TRAVEL_MODE_META).map(([k, meta]) => (
                    <option key={k} value={k}>
                      {meta.label}
                    </option>
                  ))}
                </Select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="stop-insert-arrival"
                className="mb-1 block text-xs font-semibold text-white/75"
              >
                Arrival (Optional)
              </label>
              <Input
                id="stop-insert-arrival"
                type="datetime-local"
                value={newArrival}
                onChange={(e) => setNewArrival(e.target.value)}
              />
            </div>
            <div>
              <label
                htmlFor="stop-insert-departure"
                className="mb-1 block text-xs font-semibold text-white/75"
              >
                Departure (Optional)
              </label>
              <Input
                id="stop-insert-departure"
                type="datetime-local"
                value={newDeparture}
                onChange={(e) => setNewDeparture(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="stop-insert-duration"
                className="mb-1 block text-xs font-semibold text-white/75"
              >
                Stay (Hours)
              </label>
              <Input
                id="stop-insert-duration"
                type="number"
                step="0.5"
                min="0"
                placeholder="e.g., 4"
                value={newDuration}
                onChange={(e) => setNewDuration(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <label
                htmlFor="stop-insert-notes"
                className="mb-1 block text-xs font-semibold text-white/75"
              >
                Notes
              </label>
              <Input
                id="stop-insert-notes"
                placeholder="e.g., Quick lunch & Dargah visit"
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setInsertAfterOrder(null)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Inserting...' : 'Save Stop'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Stop Modal */}
      <Modal
        open={Boolean(editingStop)}
        onClose={() => setEditingStop(null)}
        title={`Edit Stop: ${editingStop?.name ?? ''}`}
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="stop-edit-name"
              className="mb-1 block text-xs font-semibold text-white/75"
            >
              Stop Name *
            </label>
            <LocationAutocompleteInput
              id="stop-edit-name"
              required
              value={editName}
              onValueChange={setEditName}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="stop-edit-arrival"
                className="mb-1 block text-xs font-semibold text-white/75"
              >
                Arrival Date & Time
              </label>
              <Input
                id="stop-edit-arrival"
                type="datetime-local"
                value={editArrival}
                onChange={(e) => setEditArrival(e.target.value)}
              />
            </div>
            <div>
              <label
                htmlFor="stop-edit-departure"
                className="mb-1 block text-xs font-semibold text-white/75"
              >
                Departure Date & Time
              </label>
              <Input
                id="stop-edit-departure"
                type="datetime-local"
                value={editDeparture}
                onChange={(e) => setEditDeparture(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="stop-edit-duration"
              className="mb-1 block text-xs font-semibold text-white/75"
            >
              Duration of Stay (Hours)
            </label>
            <Input
              id="stop-edit-duration"
              type="number"
              step="0.5"
              min="0"
              value={editDuration}
              onChange={(e) => setEditDuration(e.target.value)}
            />
          </div>

          <div>
            <label
              htmlFor="stop-edit-notes"
              className="mb-1 block text-xs font-semibold text-white/75"
            >
              Notes & Booking Info
            </label>
            <Textarea
              id="stop-edit-notes"
              placeholder="Train number, hotel check-in details, must-visit spots..."
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setEditingStop(null)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
