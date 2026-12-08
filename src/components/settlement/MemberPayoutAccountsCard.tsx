'use client';

import { Building2, QrCode, Smartphone } from 'lucide-react';
import * as React from 'react';
import type { TripMember } from '@/lib/types';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../ui/card';

interface MemberPayoutAccountsCardProps {
  members: TripMember[];
  onInspectMember: (member: TripMember) => void;
}

export function MemberPayoutAccountsCard({
  members,
  onInspectMember,
}: MemberPayoutAccountsCardProps) {
  return (
    <Card className="no-print print-shadow-none">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-emerald-300" />
          <CardTitle>Member Payout Accounts (UPI &amp; Bank)</CardTitle>
        </div>
        <CardDescription>
          View or add each member&apos;s UPI QR code, UPI ID / mobile number,
          and bank account details for direct settlements.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {members.map((m) => {
            const hasUpi = Boolean(m.upi_id || m.upi_qr_data || m.upi_number);
            const hasBank = Boolean(m.bank_account_number || m.bank_ifsc);
            return (
              <div
                key={m.id}
                className="flex flex-col justify-between gap-3 border border-white/15 bg-white/[0.03] p-3.5"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-bold text-white">
                      {m.display_name}
                    </span>
                    <Badge variant={m.role === 'admin' ? 'indigo' : 'default'}>
                      {m.role === 'admin' ? 'Admin' : 'Member'}
                    </Badge>
                  </div>
                  <div className="space-y-0.5 text-[11px] text-white/65">
                    <div className="flex items-center gap-1.5 font-mono truncate">
                      <Smartphone className="h-3 w-3 shrink-0 text-emerald-300" />
                      <span className="truncate">
                        {m.upi_id ||
                          m.upi_number ||
                          (m.upi_qr_data ? 'QR Uploaded' : 'No UPI set')}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 font-mono truncate">
                      <Building2 className="h-3 w-3 shrink-0 text-sky-300" />
                      <span className="truncate">
                        {hasBank
                          ? `${m.bank_name || 'Bank'} • ${m.bank_account_number?.slice(-4) || m.bank_ifsc || ''}`
                          : 'No bank added'}
                      </span>
                    </div>
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant={hasUpi || hasBank ? 'secondary' : 'outline'}
                  className="w-full"
                  onClick={() => onInspectMember(m)}
                >
                  <QrCode className="h-3.5 w-3.5" />
                  {hasUpi || hasBank ? 'View QR / Bank' : 'Add UPI / Bank'}
                </Button>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
