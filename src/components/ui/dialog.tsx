'use client';

import { X } from 'lucide-react';
import * as React from 'react';
import { cn } from '@/lib/utils';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  maxWidthClass = 'max-w-lg',
}: ModalProps) {
  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-md sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          'animate-modal-pop relative max-h-[92vh] w-full overflow-y-auto border border-white/15 bg-neutral-950/92 text-white shadow-[0_24px_80px_rgba(0,0,0,0.75)] backdrop-blur-2xl',
          maxWidthClass
        )}
      >
        <div
          aria-hidden="true"
          className="rotating-border-light pointer-events-none absolute inset-0 hidden sm:block"
        />

        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-white/15 bg-neutral-950/95 px-5 py-4 backdrop-blur-xl">
          <div>
            <h2
              id="modal-title"
              className="text-lg font-bold tracking-tight text-white"
            >
              {title}
            </h2>
            {description ? (
              <p className="mt-0.5 text-xs text-white/60">{description}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/55 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="relative z-10 p-5">{children}</div>
      </div>
    </div>
  );
}
