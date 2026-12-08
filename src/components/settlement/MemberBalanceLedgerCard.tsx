'use client';

import * as React from 'react';
import type { MemberBalanceSummary } from '@/lib/finance';
import { formatMoney } from '@/lib/format';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';

interface MemberBalanceLedgerCardProps {
  balances: MemberBalanceSummary[];
  currency: string;
}

export function MemberBalanceLedgerCard({
  balances,
  currency,
}: MemberBalanceLedgerCardProps) {
  return (
    <Card className="print-break-inside-avoid print-shadow-none">
      <CardHeader>
        <CardTitle>Member Balance Ledger</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/15 text-xs uppercase text-white/55 print:border-slate-200 print:text-slate-500">
                <th className="py-2 pr-4 font-semibold">Member</th>
                <th className="py-2 px-3 text-right font-semibold">Paid</th>
                <th className="py-2 px-3 text-right font-semibold">Consumed</th>
                <th className="py-2 pl-3 text-right font-semibold">
                  Net Balance
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 tabular-nums print:divide-slate-100">
              {balances.map((b) => (
                <tr key={b.memberId}>
                  <td className="py-2.5 pr-4 font-semibold text-white print:text-slate-900">
                    {b.displayName}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-white/75 print:text-slate-700">
                    {formatMoney(b.paidMinor, currency)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-white/75 print:text-slate-700">
                    {formatMoney(b.consumedMinor, currency)}
                  </td>
                  <td
                    className={`py-2.5 pl-3 text-right font-mono font-bold ${
                      b.netMinor > 0
                        ? 'text-emerald-300 print:text-emerald-700'
                        : b.netMinor < 0
                          ? 'text-rose-300 print:text-rose-600'
                          : 'text-white/60 print:text-slate-600'
                    }`}
                  >
                    {formatMoney(b.netMinor, currency, { showSign: true })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
