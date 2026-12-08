'use client';

import { ChevronDown, Compass, Utensils } from 'lucide-react';
import * as React from 'react';

interface StopInsights {
  places: Array<{ name: string; why: string }>;
  food: Array<{ dish: string; where: string }>;
  tip: string;
}

export function StopInsightsDrawer({ stopName }: { stopName: string }) {
  const [open, setOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [insights, setInsights] = React.useState<StopInsights | null>(null);

  async function handleToggle() {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (!nextOpen || insights || loading) return;

    const cacheKey = `trippo_stop_insights_${stopName.trim().toLowerCase()}`;
    try {
      const saved = window.localStorage.getItem(cacheKey);
      if (saved) {
        setInsights(JSON.parse(saved) as StopInsights);
        return;
      }
    } catch {
      // ignore localStorage read errors
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/stops/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stopName }),
      });
      const json = (await res.json()) as {
        available?: boolean;
        data?: StopInsights;
        reason?: string;
      };
      if (json.available && json.data) {
        setInsights(json.data);
        try {
          window.localStorage.setItem(cacheKey, JSON.stringify(json.data));
        } catch {
          // ignore storage quota errors
        }
      } else {
        setError(json.reason || 'Suggestions unavailable right now');
      }
    } catch {
      setError('Suggestions unavailable right now');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-2.5 border-t border-white/10 pt-2">
      <button
        type="button"
        onClick={() => void handleToggle()}
        className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-cyan-200/85 transition-colors hover:text-cyan-100 cursor-pointer"
      >
        <Compass className="h-3 w-3 text-cyan-300" />
        <span>Explore {stopName}</span>
        <ChevronDown
          className={`h-3 w-3 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="mt-2 space-y-2 border border-white/10 bg-white/[0.03] p-2.5 text-xs">
          {loading ? (
            <p className="text-[11px] text-white/60">
              Fetching highlights for {stopName}...
            </p>
          ) : error || !insights ? (
            <p className="text-[11px] text-white/55">
              {error || 'Suggestions unavailable right now'}
            </p>
          ) : (
            <>
              {insights.places.length > 0 && (
                <div>
                  <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                    Places to Visit
                  </div>
                  <ul className="space-y-0.5 text-[11px] text-white/80">
                    {insights.places.map((p, i) => (
                      <li key={i}>
                        <span className="font-semibold text-white">
                          {p.name}
                        </span>{' '}
                        — {p.why}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {insights.food.length > 0 && (
                <div>
                  <div className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                    <Utensils className="h-2.5 w-2.5" />
                    Local Food
                  </div>
                  <ul className="space-y-0.5 text-[11px] text-white/80">
                    {insights.food.map((f, i) => (
                      <li key={i}>
                        <span className="font-semibold text-white">
                          {f.dish}
                        </span>{' '}
                        ({f.where})
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {insights.tip && (
                <p className="text-[11px] text-white/65">
                  <span className="font-semibold text-white/85">Tip:</span>{' '}
                  {insights.tip}
                </p>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
