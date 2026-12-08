'use client';

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { MapPin, Plus } from 'lucide-react';
import * as React from 'react';
import { estimateLegTravel } from '@/lib/route';
import type { RouteStop, Trip } from '@/lib/types';
import { Button } from '../ui/button';
import { RouteMap } from './RouteMap';
import { StopCard } from './StopCard';
import { EditStopModal, InsertStopModal } from './StopModals';
import { TravelModeConnector } from './TravelModeConnector';
import { useRoutePlanner } from './use-route-planner';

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
  const planner = useRoutePlanner({
    tripId: trip.id,
    stops,
    actorName,
    onChanged,
  });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Timeline */}
      <div className="space-y-4 lg:col-span-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-y border-white/15 bg-black/45 p-4 backdrop-blur-2xl">
          <div>
            <h3 className="text-base font-bold text-white">
              Multi-Stop Route ({planner.orderedStops.length} stops)
            </h3>
            <p className="text-xs text-white/60">
              Drag stops to reorder, insert detours between legs, or switch
              transport modes.
            </p>
          </div>
          {!isClosed && (
            <Button
              size="sm"
              onClick={() =>
                planner.openInsertModal(planner.orderedStops.length - 1)
              }
            >
              <Plus className="h-4 w-4" />
              Add Stop
            </Button>
          )}
        </div>

        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={planner.handleDragEnd}
        >
          <SortableContext
            items={planner.orderedStops.map((s) => s.id)}
            strategy={verticalListSortingStrategy}
          >
            <div>
              {planner.orderedStops.map((stop, idx) => (
                <React.Fragment key={stop.id}>
                  {idx > 0 && (
                    <TravelModeConnector
                      mode={stop.travel_mode_from_prev ?? 'car'}
                      estimate={estimateLegTravel(
                        planner.orderedStops[idx - 1],
                        stop,
                        stop.travel_mode_from_prev ?? 'car'
                      )}
                      disabled={isClosed}
                      onChangeMode={(mode) =>
                        planner.handleChangeLegMode(stop, mode)
                      }
                      onInsertStopBetween={() =>
                        planner.openInsertModal(stop.stop_order - 1)
                      }
                    />
                  )}
                  <StopCard
                    stop={stop}
                    index={idx}
                    totalStops={planner.orderedStops.length}
                    disabled={isClosed}
                    onEdit={planner.openEditModal}
                    onDelete={planner.handleDeleteStop}
                    onMove={planner.handleMoveButton}
                  />
                </React.Fragment>
              ))}
            </div>
          </SortableContext>
        </DndContext>
      </div>

      {/* Right: Interactive Map */}
      <div className="lg:col-span-6">
        <div className="space-y-3 lg:sticky lg:top-20">
          <div className="flex items-center justify-between px-1">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-white">
              <MapPin className="h-4 w-4 text-emerald-300" />
              Live Multi-Modal Route Map
            </span>
            <span className="text-xs text-white/60">
              {planner.orderedStops.filter((s) => s.lat !== null).length}/
              {planner.orderedStops.length} stops mapped
            </span>
          </div>
          <RouteMap stops={planner.orderedStops} />
        </div>
      </div>

      <InsertStopModal
        open={planner.insertAfterOrder !== null}
        onClose={() => planner.setInsertAfterOrder(null)}
        prevStopName={planner.prevStopName}
        nextStopName={planner.nextStopName}
        newStopName={planner.newStopName}
        setNewStopName={planner.setNewStopName}
        newIncomingMode={planner.newIncomingMode}
        setNewIncomingMode={planner.setNewIncomingMode}
        newNextMode={planner.newNextMode}
        setNewNextMode={planner.setNewNextMode}
        newArrival={planner.newArrival}
        setNewArrival={planner.setNewArrival}
        newDeparture={planner.newDeparture}
        setNewDeparture={planner.setNewDeparture}
        newDuration={planner.newDuration}
        setNewDuration={planner.setNewDuration}
        newNotes={planner.newNotes}
        setNewNotes={planner.setNewNotes}
        saving={planner.saving}
        onSubmit={planner.handleInsertSubmit}
      />

      <EditStopModal
        editingStop={planner.editingStop}
        onClose={() => planner.setEditingStop(null)}
        editName={planner.editName}
        setEditName={planner.setEditName}
        editArrival={planner.editArrival}
        setEditArrival={planner.setEditArrival}
        editDeparture={planner.editDeparture}
        setEditDeparture={planner.setEditDeparture}
        editDuration={planner.editDuration}
        setEditDuration={planner.setEditDuration}
        editNotes={planner.editNotes}
        setEditNotes={planner.setEditNotes}
        saving={planner.saving}
        onSubmit={planner.handleEditSubmit}
      />
    </div>
  );
}
