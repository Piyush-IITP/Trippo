'use client';

import { MapPin, Sparkles } from 'lucide-react';
import * as React from 'react';
import { createPortal } from 'react-dom';
import {
  type LocationSuggestion,
  registerKnownPlace,
  suggestLocalPlaces,
} from '@/lib/geocoding';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import { cn } from '@/lib/utils';

interface LocationAutocompleteInputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'value' | 'onChange' | 'onSelect'
> {
  value: string;
  onValueChange: (nextValue: string) => void;
  onLocationPicked?: (suggestion: LocationSuggestion) => void;
}

export function LocationAutocompleteInput({
  value,
  onValueChange,
  onLocationPicked,
  className,
  id,
  placeholder,
  onFocus,
  onBlur,
  onKeyDown,
  ...props
}: LocationAutocompleteInputProps) {
  const generatedId = React.useId();
  const listboxId = `loc-listbox-${generatedId}`;

  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const [open, setOpen] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(-1);
  const [suggestions, setSuggestions] = React.useState<LocationSuggestion[]>(
    () => suggestLocalPlaces(value, 6)
  );
  const [dropdownRect, setDropdownRect] = React.useState<{
    top: number;
    left: number;
    width: number;
    openUpwards: boolean;
  } | null>(null);

  const debouncedQuery = useDebouncedValue(value, 220);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const updatePosition = React.useCallback(() => {
    const el = inputRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpwards = spaceBelow < 220 && rect.top > 240;
    setDropdownRect({
      top: openUpwards ? rect.top - 6 : rect.bottom + 6,
      left: rect.left,
      width: Math.max(rect.width, 230),
      openUpwards,
    });
  }, []);

  React.useEffect(() => {
    if (!open) return;
    updatePosition();
    const handleReflow = () => updatePosition();
    window.addEventListener('resize', handleReflow);
    window.addEventListener('scroll', handleReflow, true);
    return () => {
      window.removeEventListener('resize', handleReflow);
      window.removeEventListener('scroll', handleReflow, true);
    };
  }, [open, updatePosition]);

  // Immediate local matches so keystrokes never feel sluggish
  React.useEffect(() => {
    setSuggestions(suggestLocalPlaces(value, 6));
    setActiveIndex(-1);
  }, [value]);

  // Enrich asynchronously with live OpenStreetMap Nominatim results when >= 2 chars
  React.useEffect(() => {
    const q = debouncedQuery.trim();
    if (!open || q.length < 2) return;

    const controller = new AbortController();
    fetch(`/api/locations/suggest?q=${encodeURIComponent(q)}`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { suggestions?: LocationSuggestion[] } | null) => {
        if (data?.suggestions && Array.isArray(data.suggestions)) {
          setSuggestions(data.suggestions);
        }
      })
      .catch(() => {
        // Keep fast local suggestions silently on abort or offline error
      });

    return () => controller.abort();
  }, [debouncedQuery, open]);

  function handleSelect(item: LocationSuggestion) {
    registerKnownPlace(item.name, { lat: item.lat, lng: item.lng });
    onValueChange(item.name);
    onLocationPicked?.(item);
    setOpen(false);
    setActiveIndex(-1);
  }

  function handleInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setActiveIndex(0);
      } else if (suggestions.length > 0) {
        setActiveIndex((prev) => (prev + 1) % suggestions.length);
      }
    } else if (e.key === 'ArrowUp' && open && suggestions.length > 0) {
      e.preventDefault();
      setActiveIndex(
        (prev) => (prev - 1 + suggestions.length) % suggestions.length
      );
    } else if (
      e.key === 'Enter' &&
      open &&
      activeIndex >= 0 &&
      suggestions[activeIndex]
    ) {
      e.preventDefault();
      handleSelect(suggestions[activeIndex]);
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      e.stopPropagation();
      e.nativeEvent.stopImmediatePropagation();
      setOpen(false);
      setActiveIndex(-1);
    }
    onKeyDown?.(e);
  }

  const showMenu = open && mounted && suggestions.length > 0 && dropdownRect;

  return (
    <div className="relative w-full">
      <input
        ref={inputRef}
        id={id}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={Boolean(showMenu)}
        aria-controls={listboxId}
        aria-activedescendant={
          showMenu && activeIndex >= 0
            ? `${listboxId}-opt-${activeIndex}`
            : undefined
        }
        autoComplete="off"
        value={value}
        placeholder={placeholder}
        onChange={(e) => {
          onValueChange(e.target.value);
          if (!open) setOpen(true);
        }}
        onFocus={(e) => {
          setOpen(true);
          updatePosition();
          onFocus?.(e);
        }}
        onBlur={(e) => {
          window.setTimeout(() => setOpen(false), 120);
          onBlur?.(e);
        }}
        onKeyDown={handleInputKeyDown}
        className={cn(
          'flex h-10 w-full rounded-xl border border-white/20 bg-white/[0.06] px-3 py-2 text-sm text-white placeholder:text-white/45 transition-all focus-visible:border-cyan-400/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/25 disabled:cursor-not-allowed disabled:opacity-50',
          className
        )}
        {...props}
      />

      {showMenu &&
        createPortal(
          <div
            id={listboxId}
            role="listbox"
            aria-label="Location suggestions"
            style={{
              position: 'fixed',
              top: dropdownRect.top,
              left: dropdownRect.left,
              width: dropdownRect.width,
              transform: dropdownRect.openUpwards
                ? 'translateY(-100%)'
                : undefined,
            }}
            className="z-[200] max-h-56 overflow-y-auto rounded-xl border border-cyan-400/35 bg-[#07111a]/95 p-1 text-white shadow-[0_18px_42px_rgba(0,0,0,0.72)] backdrop-blur-2xl"
          >
            <div className="flex items-center justify-between px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-cyan-200/70">
              <span>{value.trim() ? 'Matching Places' : 'Popular Hubs'}</span>
              <Sparkles className="h-3 w-3 text-cyan-300" aria-hidden="true" />
            </div>
            {suggestions.map((item, idx) => {
              const highlighted = idx === activeIndex;
              return (
                <button
                  key={`${item.name}-${item.region}-${idx}`}
                  id={`${listboxId}-opt-${idx}`}
                  type="button"
                  role="option"
                  aria-selected={highlighted}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleSelect(item)}
                  className={cn(
                    'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer',
                    highlighted
                      ? 'bg-cyan-400/20 text-white'
                      : 'text-white/85 hover:bg-white/10 hover:text-white'
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <MapPin
                      className="h-3.5 w-3.5 shrink-0 text-cyan-300"
                      aria-hidden="true"
                    />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-white">
                        {item.name}
                      </span>
                      {item.region && (
                        <span className="block truncate text-[10px] text-white/55">
                          {item.region}
                        </span>
                      )}
                    </span>
                  </span>
                  <span className="shrink-0 rounded-full border border-white/15 bg-white/[0.06] px-2 py-0.5 text-[10px] text-white/65">
                    {item.source === 'popular' ? 'Popular' : 'Map'}
                  </span>
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </div>
  );
}
