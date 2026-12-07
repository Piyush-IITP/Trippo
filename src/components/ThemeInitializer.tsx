'use client';

import * as React from 'react';
import { Toaster } from 'sonner';
import { applyTheme, getSavedTheme, subscribeTheme } from '@/lib/theme';
import type { ThemePref } from '@/lib/types';

export function ThemeClientProvider() {
  const [theme, setTheme] = React.useState<ThemePref>('light');

  React.useEffect(() => {
    const initial = getSavedTheme();
    setTheme(initial);
    applyTheme(initial);
    return subscribeTheme((next) => setTheme(next));
  }, []);

  return <Toaster richColors theme={theme} position="top-center" closeButton />;
}
