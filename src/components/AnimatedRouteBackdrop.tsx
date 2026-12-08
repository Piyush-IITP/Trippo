'use client';

import Image from 'next/image';
import * as React from 'react';

interface AnimatedRouteBackdropProps {
  imageSrc?: string;
  imageAlt?: string;
  dimClassName?: string;
  showRouteOverlay?: boolean;
}

/**
 * Editorial scenic hero backdrop with subtle Ken Burns drift, gentle pointer parallax,
 * drifting atmospheric mist, and an animated multi-stop SVG route trajectory.
 */
export function AnimatedRouteBackdrop({
  imageSrc = '/images/hero-roadtrip.webp',
  imageAlt = 'Scenic mountain highway at twilight',
  dimClassName = 'bg-gradient-to-t from-black/85 via-black/45 to-black/35',
  showRouteOverlay = true,
}: AnimatedRouteBackdropProps) {
  const [offset, setOffset] = React.useState({ x: 0, y: 0 });

  React.useEffect(() => {
    if (
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 14;
      const ny = (e.clientY / window.innerHeight - 0.5) * 10;
      setOffset({ x: -nx, y: -ny });
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, []);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden select-none">
      {/* Subtle pointer-parallax wrapper + continuous Ken Burns drift */}
      <div
        className="absolute -inset-4 transition-transform duration-700 ease-out will-change-transform"
        style={{
          transform: `translate3d(${offset.x.toFixed(1)}px, ${offset.y.toFixed(
            1
          )}px, 0)`,
        }}
      >
        <Image
          src={imageSrc}
          alt={imageAlt}
          fill
          priority
          sizes="100vw"
          className="object-cover object-center animate-kenburns"
        />
      </div>

      {/* Drifting ambient mist layer */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_25%,rgba(255,255,255,0.14),transparent_55%),radial-gradient(ellipse_at_80%_75%,rgba(251,191,36,0.10),transparent_50%)] animate-mist-drift" />

      {/* Editorial vignette */}
      <div className={`absolute inset-0 ${dimClassName}`} />

      {/* Animated Multi-Stop Trajectory Overlay */}
      {showRouteOverlay && (
        <svg
          viewBox="0 0 1200 520"
          fill="none"
          aria-hidden="true"
          className="absolute inset-0 h-full w-full opacity-55"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <linearGradient
              id="trippoRouteGrad"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="0%"
            >
              <stop offset="0%" stopColor="rgba(255,255,255,0.08)" />
              <stop offset="35%" stopColor="rgba(255,255,255,0.55)" />
              <stop offset="75%" stopColor="rgba(255,255,255,0.75)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0.15)" />
            </linearGradient>
            <filter
              id="trippoGlow"
              x="-40%"
              y="-40%"
              width="180%"
              height="180%"
            >
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Subtle curved trajectory path across upper valley */}
          <path
            id="trippoHeroPath"
            d="M 80 340 C 260 220, 420 265, 580 175 C 740 85, 910 175, 1110 95"
            stroke="url(#trippoRouteGrad)"
            strokeWidth="1.75"
            strokeDasharray="6 8"
            className="animate-route-dash"
          />

          {/* Waypoint stop nodes */}
          {[
            { cx: 190, cy: 274, label: 'DEL' },
            { cx: 430, cy: 235, label: 'JAI' },
            { cx: 685, cy: 137, label: 'PUS' },
            { cx: 980, cy: 132, label: 'UDR' },
          ].map((pt, idx) => (
            <g key={pt.label}>
              <circle
                cx={pt.cx}
                cy={pt.cy}
                r="10"
                fill="rgba(255,255,255,0.12)"
                className="animate-beacon"
                style={{ animationDelay: `${idx * 0.7}s` }}
              />
              <circle cx={pt.cx} cy={pt.cy} r="3.5" fill="#ffffff" />
              <text
                x={pt.cx}
                y={pt.cy - 14}
                textAnchor="middle"
                fill="rgba(255,255,255,0.72)"
                fontSize="10"
                fontFamily="monospace"
                letterSpacing="1.5"
              >
                {pt.label}
              </text>
            </g>
          ))}

          {/* Moving traveler beacon along the curved route */}
          <circle r="4.5" fill="#ffffff" filter="url(#trippoGlow)">
            <animateMotion
              dur="14s"
              repeatCount="indefinite"
              path="M 80 340 C 260 220, 420 265, 580 175 C 740 85, 910 175, 1110 95"
            />
          </circle>
        </svg>
      )}
    </div>
  );
}
