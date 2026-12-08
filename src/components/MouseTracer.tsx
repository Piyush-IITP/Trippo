'use client';

import * as React from 'react';

interface TrailSample {
  x: number;
  y: number;
  time: number;
}

const MAX_AGE_MS = 260;
const MAX_POINTS = 22;

export function MouseTracer() {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const circleRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (!finePointer || reducedMotion) return;

    const canvas = canvasRef.current;
    const circle = circleRef.current;
    if (!canvas || !circle) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const pointer = {
      x: -100,
      y: -100,
      cx: -100,
      cy: -100,
      visible: false,
      interactive: false,
      pressed: false,
      textInput: false,
    };

    const trail: TrailSample[] = [];

    function resize() {
      if (!canvas || !ctx) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    window.addEventListener('resize', resize);

    function isInteractiveEl(el: EventTarget | null): boolean {
      if (!(el instanceof Element)) return false;
      return Boolean(
        el.closest('a, button, [role="button"], summary, label[for]')
      );
    }

    function isTextOrMapEl(el: EventTarget | null): boolean {
      if (!(el instanceof Element)) return false;
      return Boolean(
        el.closest(
          'input, textarea, select, [contenteditable="true"], .leaflet-container'
        )
      );
    }

    function onPointerMove(e: PointerEvent) {
      if (e.pointerType && e.pointerType !== 'mouse') return;

      document.documentElement.classList.add('trippo-cursor-active');

      const firstMove = !pointer.visible;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      if (firstMove) {
        pointer.cx = e.clientX;
        pointer.cy = e.clientY;
      }

      pointer.textInput = isTextOrMapEl(e.target);
      pointer.interactive = !pointer.textInput && isInteractiveEl(e.target);
      pointer.visible = true;

      if (!pointer.textInput) {
        const last = trail[trail.length - 1];
        if (
          !last ||
          Math.hypot(e.clientX - last.x, e.clientY - last.y) >= 2.5
        ) {
          trail.push({ x: e.clientX, y: e.clientY, time: performance.now() });
          if (trail.length > MAX_POINTS) trail.shift();
        }
      }
    }

    function onPointerDown(e: PointerEvent) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      pointer.pressed = true;
    }

    function onPointerUp() {
      pointer.pressed = false;
    }

    function onPointerLeave() {
      pointer.visible = false;
      trail.length = 0;
    }

    function render(now: number) {
      if (!ctx || !canvas || !circle) return;

      // Update smoothed circle pointer first so tip and circle align cleanly
      if (pointer.visible && !pointer.textInput) {
        pointer.cx += (pointer.x - pointer.cx) * 0.48;
        pointer.cy += (pointer.y - pointer.cy) * 0.48;

        const scale = pointer.pressed ? 0.75 : pointer.interactive ? 1.45 : 1;
        circle.style.opacity = '1';
        circle.style.transform = `translate3d(${pointer.cx}px, ${pointer.cy}px, 0) translate(-50%, -50%) scale(${scale})`;
      } else {
        circle.style.opacity = '0';
      }

      // Prune stale trail points
      while (trail.length > 0 && now - trail[0].time > MAX_AGE_MS) {
        trail.shift();
      }

      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      // Draw short glowing tracing path
      if (trail.length >= 2 && pointer.visible && !pointer.textInput) {
        const pathDarkSurface =
          document.documentElement.classList.contains('dark') ||
          window.location.pathname === '/' ||
          window.location.pathname === '/auth';

        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        for (let i = 1; i < trail.length; i++) {
          const prev = trail[i - 1];
          const curr = trail[i];
          const life = Math.max(0, 1 - (now - curr.time) / MAX_AGE_MS);
          const progress = i / (trail.length - 1);
          const alpha = life * progress * (pathDarkSurface ? 0.55 : 0.38);

          if (alpha <= 0.01) continue;

          ctx.beginPath();
          const prevMidX = i === 1 ? prev.x : (trail[i - 2].x + prev.x) * 0.5;
          const prevMidY = i === 1 ? prev.y : (trail[i - 2].y + prev.y) * 0.5;
          const currMidX = (prev.x + curr.x) * 0.5;
          const currMidY = (prev.y + curr.y) * 0.5;

          ctx.moveTo(prevMidX, prevMidY);
          ctx.quadraticCurveTo(prev.x, prev.y, currMidX, currMidY);
          ctx.lineWidth = 0.7 + progress * 1.6;
          ctx.strokeStyle = pathDarkSurface
            ? `rgba(255, 255, 255, ${alpha.toFixed(3)})`
            : `rgba(15, 23, 42, ${alpha.toFixed(3)})`;
          ctx.stroke();
        }

        // Smooth tip connecting directly into the smoothed circle pointer
        const last = trail[trail.length - 1];
        const prev = trail[trail.length - 2];
        const tipLife = Math.max(0, 1 - (now - last.time) / MAX_AGE_MS);
        const tipAlpha = tipLife * (pathDarkSurface ? 0.6 : 0.42);
        if (tipAlpha > 0.01) {
          ctx.beginPath();
          ctx.moveTo((prev.x + last.x) * 0.5, (prev.y + last.y) * 0.5);
          ctx.quadraticCurveTo(last.x, last.y, pointer.cx, pointer.cy);
          ctx.lineWidth = 2.1;
          ctx.strokeStyle = pathDarkSurface
            ? `rgba(167, 243, 208, ${tipAlpha.toFixed(3)})`
            : `rgba(15, 118, 110, ${tipAlpha.toFixed(3)})`;
          ctx.stroke();
        }
      }

      rafId = window.requestAnimationFrame(render);
    }

    document.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.addEventListener('pointerup', onPointerUp, { passive: true });
    document.documentElement.addEventListener('mouseleave', onPointerLeave);

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('pointerup', onPointerUp);
      document.documentElement.removeEventListener(
        'mouseleave',
        onPointerLeave
      );
      document.documentElement.classList.remove('trippo-cursor-active');
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[9998]"
      />
      <div
        ref={circleRef}
        aria-hidden="true"
        style={{ opacity: 0, willChange: 'transform, opacity' }}
        className="pointer-events-none fixed left-0 top-0 z-[9999] flex h-4 w-4 items-center justify-center rounded-full border-[1.75px] border-white mix-blend-difference transition-opacity duration-150"
      >
        <span className="h-1 w-1 rounded-full bg-white" />
      </div>
    </>
  );
}
