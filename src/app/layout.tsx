import type { Metadata, Viewport } from 'next';
import { MouseTracer } from '@/components/MouseTracer';
import { RouteTransitionOverlay } from '@/components/RouteTransitionOverlay';
import { ThemeClientProvider } from '@/components/ThemeInitializer';
import './globals.css';

export const metadata: Metadata = {
  title: 'Trippo — Plan every stop. Split every rupee.',
  description:
    'Plan multi-modal multi-stop group trips, split shared expenses accurately for late joiners & early leavers, and settle with minimal UPI transfers.',
  icons: {
    icon: [
      { url: '/images/trippo-logo.png', type: 'image/png', sizes: '512x512' },
    ],
    shortcut: '/images/trippo-logo.png',
    apple: '/apple-icon.png',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#0f766e',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased selection:bg-teal-100 selection:text-teal-900 dark:bg-slate-950 dark:text-slate-100">
        {children}
        <MouseTracer />
        <RouteTransitionOverlay />
        <ThemeClientProvider />
      </body>
    </html>
  );
}
