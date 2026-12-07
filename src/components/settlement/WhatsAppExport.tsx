'use client';

import { Check, Copy, MessageSquareShare, Printer } from 'lucide-react';
import * as React from 'react';
import { toast } from 'sonner';
import type { Settlement } from '@/lib/finance';
import { buildWhatsAppSummary } from '@/lib/format';
import type { Trip, TripMember } from '@/lib/types';
import { Button } from '../ui/button';

interface WhatsAppExportProps {
  trip: Trip;
  members: TripMember[];
  totalMinor: number;
  perPersonAverageMinor: number;
  settlements: Settlement[];
}

export function WhatsAppExport({
  trip,
  members,
  totalMinor,
  perPersonAverageMinor,
  settlements,
}: WhatsAppExportProps) {
  const [copied, setCopied] = React.useState(false);

  async function handleCopySummary() {
    const text = buildWhatsAppSummary({
      trip,
      members,
      totalMinor,
      perPersonAverageMinor,
      settlements,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success('WhatsApp settlement summary copied to clipboard!');
    } catch {
      toast.error('Clipboard permission unavailable');
    }
  }

  return (
    <div className="no-print flex flex-wrap gap-2">
      <Button variant="outline" size="sm" onClick={handleCopySummary}>
        {copied ? (
          <Check className="h-4 w-4 text-emerald-600" />
        ) : (
          <MessageSquareShare className="h-4 w-4 text-emerald-600" />
        )}
        {copied ? 'Copied Summary!' : 'Copy for WhatsApp'}
      </Button>
      <Button variant="outline" size="sm" onClick={() => window.print()}>
        <Printer className="h-4 w-4 text-slate-600" />
        Print / Save PDF
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={handleCopySummary}
        className="hidden"
        aria-hidden="true"
      >
        <Copy className="h-4 w-4" />
      </Button>
    </div>
  );
}
