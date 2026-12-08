'use client';

import { Sparkles, Wand2 } from 'lucide-react';
import * as React from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';

interface ExpenseQuickAddBarProps {
  value: string;
  onChange: (val: string) => void;
  onParse: () => void;
  parsing: boolean;
}

export function ExpenseQuickAddBar({
  value,
  onChange,
  onParse,
  parsing,
}: ExpenseQuickAddBarProps) {
  return (
    <div className="border-l-2 border-emerald-400/80 bg-white/[0.04] p-3">
      <label
        htmlFor="expense-nl-input"
        className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-emerald-300"
      >
        <Sparkles className="h-3.5 w-3.5 text-amber-300" />
        Quick-Add Sentence (Optional)
      </label>
      <div className="flex gap-2">
        <Input
          id="expense-nl-input"
          placeholder='e.g. "Riya paid 2400 for Jaipur dinner split equally"'
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              onParse();
            }
          }}
        />
        <Button
          type="button"
          variant="outline"
          onClick={onParse}
          disabled={parsing || !value.trim()}
        >
          <Wand2 className="h-4 w-4 text-emerald-300" />
          {parsing ? 'Parsing...' : 'Fill'}
        </Button>
      </div>
    </div>
  );
}
