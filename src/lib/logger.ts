const isDev = process.env.NODE_ENV !== 'production';

export const logger = {
  warn(context: string, detail?: unknown) {
    if (isDev) {
      console.warn(`[trippo] ${context}`, detail ?? '');
    }
  },
  error(context: string, err?: unknown) {
    const safeMsg = err instanceof Error ? err.message : 'Unexpected error';
    console.error(`[trippo] ${context}: ${safeMsg}`);
  },
};
