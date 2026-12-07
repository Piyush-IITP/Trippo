'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowDown,
  ArrowUp,
  Clock,
  Edit3,
  GripVertical,
  MapPin,
  StickyNote,
  Trash2,
} from 'lucide-react';
import * as React from 'react';
import { formatDateTimeReadable } from '@/lib/format';
import type { RouteStop } from '@/lib/types';
import { Badge } from '../ui/badge';

interface StopCardProps {
  stop: RouteStop;
  index: number;
  totalStops: number;
  disabled?: boolean;
  onEdit: (stop: RouteStop) => void;
  onDelete: (stop: RouteStop) => void;
  onMove: (index: number, direction: 'up' | 'down') => void;
}

export function StopCard({
  stop,
  index,
  totalStops,
  disabled,
  onEdit,
  onDelete,
  onMove,
}: StopCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: stop.id, disabled });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const isOrigin = index === 0;
  const isDestination = index === totalStops - 1;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`relative rounded-2xl border bg-white p-3.5 transition-shadow ${
        isDragging
          ? 'z-30 border-teal-500 shadow-xl ring-2 ring-teal-500/20'
          : 'border-slate-200/90 shadow-2xs hover:border-slate-300'
      }`}
    >
      <div className="flex items-start gap-2.5">
        {/* Drag handle + stop marker */}
        <div className="flex items-center gap-1.5 pt-0.5">
          {!disabled && (
            <button
              type="button"
              {...attributes}
              {...listeners}
              aria-label={`Drag to reorder ${stop.name}`}
              className="flex h-7 w-6 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-grab active:cursor-grabbing touch-none"
            >
              <GripVertical className="h-4 w-4" />
            </button>
          )}
          <div
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold text-white shadow-xs ${
              isOrigin
                ? 'bg-teal-700'
                : isDestination
                ? 'bg-orange-600'
                : 'bg-slate-800'
            }`}
          >
            {index + 1}
          </div>
        </div>

        {/* Stop content */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <h4 className="text-sm font-bold text-slate-900 sm:text-base">
                {stop.name}
              </h4>
              {isOrigin && <Badge variant="default">Origin</Badge>}
              {isDestination && <Badge variant="accent">Destination</Badge>}
              {!isOrigin && !isDestination && (
                <Badge variant="secondary">Stop {index}</Badge>
              )}
              {stop.duration_hours !== null && stop.duration_hours > 0 && (
                <Badge variant="indigo">
                  <Clock className="h-3 w-3" />
                  {stop.duration_hours}h stay
                </Badge>
              )}
            </div>

            {!disabled && (
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => onMove(index, 'up')}
                  aria-label="Move stop up"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={index === totalStops - 1}
                  onClick={() => onMove(index, 'down')}
                  aria-label="Move stop down"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onEdit(stop)}
                  aria-label={`Edit ${stop.name}`}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-teal-700 cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
                {totalStops > 2 && (
                  <button
                    type="button"
                    onClick={() => onDelete(stop)}
                    aria-label={`Remove ${stop.name}`}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>

          {(stop.arrival_at || stop.departure_at) && (
            <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
              {stop.arrival_at && (
                <span>
                  <span className="font-semibold text-slate-600">Arr:</span>{' '}
                  {formatDateTimeReadable(stop.arrival_at)}
                </span>
              )}
              {stop.departure_at && (
                <span>
                  <span className="font-semibold text-slate-600">Dep:</span>{' '}
                  {formatDateTimeReadable(stop.departure_at)}
                </span>
              )}
            </div>
          )}

          {stop.notes && (
            <p className="mt-1.5 flex items-start gap-1.5 text-xs text-slate-600">
              <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span>{stop.notes}</span>
            </p>
          )}

          {stop.lat === null && (
            <div className="mt-1.5 flex items-center gap-1 text-[11px] text-amber-700">
              <MapPin className="h-3 w-3" />
              <span>Coordinates pending — tap Edit to set or retry place name</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
