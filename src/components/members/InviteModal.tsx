'use client';

import { Check, Copy, Link2, QrCode } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import * as React from 'react';
import { toast } from 'sonner';
import type { Trip } from '@/lib/types';
import { Button } from '../ui/button';
import { Modal } from '../ui/dialog';

interface InviteModalProps {
  open: boolean;
  onClose: () => void;
  trip: Trip;
}

export function InviteModal({ open, onClose, trip }: InviteModalProps) {
  const [copiedCode, setCopiedCode] = React.useState(false);
  const [copiedUrl, setCopiedUrl] = React.useState(false);

  const joinUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/join/${trip.join_code}`
      : `/join/${trip.join_code}`;

  async function copyText(text: string, type: 'code' | 'url') {
    try {
      await navigator.clipboard.writeText(text);
      if (type === 'code') {
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 1800);
      } else {
        setCopiedUrl(true);
        setTimeout(() => setCopiedUrl(false), 1800);
      }
      toast.success(
        type === 'code' ? 'Join code copied!' : 'Invite link copied!'
      );
    } catch {
      toast.error('Clipboard permission unavailable');
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Invite Companions"
      description="Friends who join via this code automatically get their exact join timestamp recorded."
    >
      <div className="space-y-5">
        <div className="border border-emerald-400/35 bg-emerald-500/10 p-4 text-center">
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
            Trip Join Code
          </div>
          <div className="mt-1 font-mono text-3xl font-extrabold tracking-widest text-white">
            {trip.join_code}
          </div>
          <Button
            size="sm"
            variant="outline"
            className="mt-3"
            onClick={() => copyText(trip.join_code, 'code')}
          >
            {copiedCode ? (
              <Check className="h-3.5 w-3.5 text-emerald-300" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copiedCode ? 'Copied Code' : 'Copy Code'}
          </Button>
        </div>

        <div>
          <label
            htmlFor="invite-share-url"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-white/75"
          >
            <Link2 className="h-3.5 w-3.5 text-emerald-300" />
            Shareable Invite URL
          </label>
          <div className="flex items-center gap-2">
            <input
              id="invite-share-url"
              readOnly
              value={joinUrl}
              className="h-10 flex-1 rounded-lg border border-white/20 bg-white/[0.06] px-3 font-mono text-xs text-white/85 focus:outline-none"
            />
            <Button size="sm" onClick={() => copyText(joinUrl, 'url')}>
              {copiedUrl ? (
                <Check className="h-4 w-4" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              Copy
            </Button>
          </div>
        </div>

        <div className="flex flex-col items-center border border-white/15 bg-white/[0.04] p-4">
          <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-white/75">
            <QrCode className="h-3.5 w-3.5 text-emerald-300" />
            Scan to Join Trip
          </div>
          <div
            className="rounded-xl p-2.5"
            style={{ backgroundColor: '#ffffff' }}
          >
            <QRCodeSVG value={joinUrl} size={140} level="M" />
          </div>
        </div>
      </div>
    </Modal>
  );
}
