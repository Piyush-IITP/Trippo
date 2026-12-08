'use client';

import { TrendingUp } from 'lucide-react';
import * as React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../ui/card';

export interface CategoryChartPoint {
  name: string;
  value: number;
  totalMinor: number;
  color: string;
}

export interface DailyChartPoint {
  dateLabel: string;
  amount: number;
  totalMinor: number;
}

export interface PaidVsConsumedPoint {
  name: string;
  Paid: number;
  Consumed: number;
}

interface SettlementChartsPanelProps {
  categoryChartData: CategoryChartPoint[];
  dailyChartData: DailyChartPoint[];
  paidVsConsumedData: PaidVsConsumedPoint[];
  currencySymbol: string;
  totalFormatted: string;
}

const CHART_TOOLTIP_STYLE = {
  backgroundColor: 'rgba(10, 12, 16, 0.94)',
  borderColor: 'rgba(255,255,255,0.18)',
  borderRadius: '10px',
  color: '#ffffff',
  fontSize: '12px',
};

export function SettlementChartsPanel({
  categoryChartData,
  dailyChartData,
  paidVsConsumedData,
  currencySymbol,
  totalFormatted,
}: SettlementChartsPanelProps) {
  const categorySummaryText = categoryChartData
    .map(
      (c) => `${c.name}: ${currencySymbol}${c.value.toLocaleString('en-IN')}`
    )
    .join(', ');

  const dailySummaryText = dailyChartData
    .map(
      (d) =>
        `${d.dateLabel}: ${currencySymbol}${d.amount.toLocaleString('en-IN')}`
    )
    .join(', ');

  const paidVsConsumedSummaryText = paidVsConsumedData
    .map(
      (p) =>
        `${p.name} paid ${currencySymbol}${p.Paid.toLocaleString('en-IN')} and consumed ${currencySymbol}${p.Consumed.toLocaleString('en-IN')}`
    )
    .join('; ');

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Category Breakdown */}
      <Card className="print-break-inside-avoid print-shadow-none">
        <CardHeader>
          <CardTitle>Category-Wise Spend</CardTitle>
          <CardDescription>
            Share of total expenditure across categories
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="sr-only">
            Category spend breakdown for {totalFormatted} total:{' '}
            {categorySummaryText || 'No category spend recorded.'}
          </p>
          <div className="h-64 w-full" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryChartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={86}
                  paddingAngle={3}
                >
                  {categoryChartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  itemStyle={{ color: '#fff' }}
                  formatter={(val) =>
                    `${currencySymbol}${Number(val).toLocaleString('en-IN')}`
                  }
                />
                <Legend
                  wrapperStyle={{
                    color: 'rgba(255,255,255,0.75)',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Day-wise Spending Trend */}
      <Card className="print-break-inside-avoid print-shadow-none">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-300" />
            Day-Wise Spending Trend
          </CardTitle>
          <CardDescription>
            Chronological spend progression across trip days
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="sr-only">
            Daily spending progression:{' '}
            {dailySummaryText || 'No daily spending recorded.'}
          </p>
          <div className="h-64 w-full" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyChartData}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.1)"
                />
                <XAxis
                  dataKey="dateLabel"
                  tick={{ fontSize: 12, fill: 'rgba(255,255,255,0.65)' }}
                  stroke="rgba(255,255,255,0.15)"
                />
                <YAxis
                  tick={{ fontSize: 12, fill: 'rgba(255,255,255,0.65)' }}
                  stroke="rgba(255,255,255,0.15)"
                />
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  itemStyle={{ color: '#fff' }}
                  labelStyle={{ color: 'rgba(255,255,255,0.7)' }}
                  formatter={(val) =>
                    `${currencySymbol}${Number(val).toLocaleString('en-IN')}`
                  }
                />
                <Bar
                  dataKey="amount"
                  name="Daily Spend"
                  fill="#34d399"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Paid vs Consumed Comparison */}
      <Card className="lg:col-span-2 print-break-inside-avoid print-shadow-none">
        <CardHeader>
          <CardTitle>Paid vs. Consumed per Member</CardTitle>
          <CardDescription>
            Side-by-side comparison of out-of-pocket payments vs actual trip
            consumption
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="sr-only">
            Paid versus consumed summary per member:{' '}
            {paidVsConsumedSummaryText || 'No member data available.'}
          </p>
          <div className="h-72 w-full" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={paidVsConsumedData}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.1)"
                />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 12, fill: 'rgba(255,255,255,0.65)' }}
                  stroke="rgba(255,255,255,0.15)"
                />
                <YAxis
                  tick={{ fontSize: 12, fill: 'rgba(255,255,255,0.65)' }}
                  stroke="rgba(255,255,255,0.15)"
                />
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  itemStyle={{ color: '#fff' }}
                  labelStyle={{ color: 'rgba(255,255,255,0.7)' }}
                  formatter={(val) =>
                    `${currencySymbol}${Number(val).toLocaleString('en-IN')}`
                  }
                />
                <Legend
                  wrapperStyle={{
                    color: 'rgba(255,255,255,0.75)',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="Paid" fill="#34d399" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Consumed" fill="#fb923c" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
