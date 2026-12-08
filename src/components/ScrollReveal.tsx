'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export function ScrollReveal({
  children,
  className,
  delayMs = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = React.useState(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setInView(entry.isIntersecting);
        }
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -40px 0px',
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: inView ? `${delayMs}ms` : '0ms' }}
      className={cn(
        'transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform',
        inView
          ? 'translate-y-0 scale-100 opacity-100'
          : 'translate-y-7 scale-[0.95] opacity-0',
        className
      )}
    >
      {children}
    </div>
  );
}

export function HeroScrollVanish({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const [progress, setProgress] = React.useState(0);

  React.useEffect(() => {
    let rafId = 0;

    const update = () => {
      const y = window.scrollY;
      // Smoothly vanish between 0px and 440px scroll
      const next = Math.min(1, Math.max(0, y / 440));
      setProgress(next);
      rafId = 0;
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const opacity = 1 - progress * 0.88;
  const scale = 1 - progress * 0.06;
  const translateY = -progress * 28;

  return (
    <div
      style={{
        opacity,
        transform: `translate3d(0, ${translateY}px, 0) scale(${scale})`,
      }}
      className={cn(
        'transition-transform duration-75 ease-out will-change-transform',
        className
      )}
    >
      {children}
    </div>
  );
}
