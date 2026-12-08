'use client';

import * as React from 'react';
import { AerialCoachSvg } from './JourneyCoachSvg';
import {
  CYCLE_DURATION,
  JOURNEY_PRESETS,
  type JourneyConfig,
  KEY_SPLINES,
  KEY_TIMES,
} from './journey-presets';
import { JourneyLandmarkGlyph } from './JourneyLandmarkGlyph';

function JourneyCanvas({ config }: { config: JourneyConfig }) {
  const { prefix } = config;
  const pathId = `${prefix}-journey-path`;
  const glowGradId = `${prefix}-route-glow`;
  const beamGradId = `${prefix}-beam-cone`;
  const shellGradId = `${prefix}-bus-shell`;
  const shadowGradId = `${prefix}-bus-shadow`;
  const blurFilterId = `${prefix}-soft-blur`;

  return (
    <div
      className={`pointer-events-none absolute inset-0 items-center justify-center overflow-hidden opacity-[0.36] sm:opacity-[0.40] ${config.wrapperClass}`}
    >
      <svg
        viewBox={config.viewBox}
        preserveAspectRatio="xMidYMid meet"
        className="h-full w-full select-none"
      >
        <defs>
          <linearGradient id={glowGradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.35)" />
            <stop offset="35%" stopColor="rgba(253,224,71,0.8)" />
            <stop offset="70%" stopColor="rgba(110,231,183,0.9)" />
            <stop offset="100%" stopColor="rgba(125,211,252,0.95)" />
          </linearGradient>

          <linearGradient id={beamGradId} x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="rgba(253, 230, 138, 0.52)" />
            <stop offset="100%" stopColor="rgba(253, 230, 138, 0)" />
          </linearGradient>

          <linearGradient id={shellGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="rgba(241, 245, 249, 0.95)" />
            <stop offset="50%" stopColor="rgba(255, 255, 255, 1)" />
            <stop offset="100%" stopColor="rgba(148, 163, 184, 0.92)" />
          </linearGradient>

          <radialGradient id={shadowGradId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(2, 6, 23, 0.72)" />
            <stop offset="75%" stopColor="rgba(2, 6, 23, 0.3)" />
            <stop offset="100%" stopColor="rgba(2, 6, 23, 0)" />
          </radialGradient>

          <filter
            id={blurFilterId}
            x="-10%"
            y="-10%"
            width="120%"
            height="120%"
          >
            <feGaussianBlur stdDeviation="4.5" />
          </filter>
        </defs>

        {/* Soft glowing winding road bed */}
        <path
          d={config.routePath}
          fill="none"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="12"
          strokeLinecap="round"
          filter={`url(#${blurFilterId})`}
        />

        {/* Continuous meandering loop road guideline */}
        <path
          id={pathId}
          d={config.routePath}
          fill="none"
          stroke="rgba(255,255,255,0.32)"
          strokeWidth="1.7"
          strokeDasharray="6 10"
          strokeLinecap="round"
        />

        {/* Illuminated path trace locked behind moving aerial coach */}
        <path
          d={config.routePath}
          fill="none"
          stroke={`url(#${glowGradId})`}
          strokeWidth="2.6"
          strokeLinecap="round"
          pathLength={1000}
          strokeDasharray="1000"
          strokeDashoffset="1000"
        >
          <animate
            attributeName="stroke-dashoffset"
            dur={CYCLE_DURATION}
            repeatCount="indefinite"
            calcMode="spline"
            keyTimes={KEY_TIMES}
            keySplines={KEY_SPLINES}
            values={config.dashValues}
          />
          <animate
            attributeName="opacity"
            dur={CYCLE_DURATION}
            repeatCount="indefinite"
            keyTimes="0; 0.03; 0.96; 1"
            values="0; 0.95; 0.95; 0"
          />
        </path>

        {/* Departure Tick */}
        <g transform={`translate(${config.startPos.x}, ${config.startPos.y})`}>
          <circle r="3.8" fill="rgba(255,255,255,0.75)" />
          <text
            x="0"
            y="18"
            textAnchor="middle"
            fill="rgba(255,255,255,0.68)"
            fontSize="9"
            fontFamily="monospace"
            letterSpacing="2"
          >
            START
          </text>
        </g>

        {/* 4 Landmark Stops: Hills, Temples, Hotels, Beaches */}
        {config.stops.map((stop) => {
          const hitTimes = `0; ${stop.arriveT}; ${stop.leaveT}; 1`;
          const arrivePre = (Number(stop.arriveT) - 0.01).toFixed(2);
          const leavePost = (Number(stop.leaveT) + 0.01).toFixed(2);
          const pulseTimes = `0; ${arrivePre}; ${stop.arriveT}; ${stop.leaveT}; ${leavePost}; 1`;

          return (
            <g key={stop.kind} transform={`translate(${stop.x}, ${stop.y})`}>
              <circle
                r="6"
                fill="none"
                stroke="rgba(167, 243, 208, 0.9)"
                strokeWidth="1.6"
                opacity="0"
              >
                <animate
                  attributeName="r"
                  dur={CYCLE_DURATION}
                  repeatCount="indefinite"
                  keyTimes={pulseTimes}
                  values="6; 6; 8; 40; 6; 6"
                />
                <animate
                  attributeName="opacity"
                  dur={CYCLE_DURATION}
                  repeatCount="indefinite"
                  keyTimes={pulseTimes}
                  values="0; 0; 0.95; 0; 0; 0"
                />
              </circle>

              <g>
                <animate
                  attributeName="opacity"
                  dur={CYCLE_DURATION}
                  repeatCount="indefinite"
                  keyTimes={hitTimes}
                  values="0.62; 1; 1; 0.62"
                />
                <JourneyLandmarkGlyph kind={stop.kind} />
              </g>

              <circle
                r="5.5"
                fill="rgba(15, 23, 42, 0.95)"
                stroke="rgba(255,255,255,0.88)"
                strokeWidth="1.6"
              />
              <circle r="2.2" fill="rgba(255,255,255,0.5)">
                <animate
                  attributeName="fill"
                  dur={CYCLE_DURATION}
                  repeatCount="indefinite"
                  keyTimes={pulseTimes}
                  values="rgba(255,255,255,0.5); rgba(255,255,255,0.5); rgba(110,231,183,1); rgba(110,231,183,1); rgba(255,255,255,0.8); rgba(255,255,255,0.5)"
                />
              </circle>

              <text
                x="0"
                y="20"
                textAnchor="middle"
                fill="rgba(255,255,255,0.75)"
                fontSize="9"
                fontFamily="monospace"
                letterSpacing="1.8"
              >
                {stop.label}
              </text>
            </g>
          );
        })}

        {/* Animated coach steering smoothly along route path */}
        <g>
          <animateMotion
            dur={CYCLE_DURATION}
            repeatCount="indefinite"
            rotate="auto"
            calcMode="spline"
            keyPoints={config.keyPoints}
            keyTimes={KEY_TIMES}
            keySplines={KEY_SPLINES}
          >
            <mpath href={`#${pathId}`} />
          </animateMotion>

          <animate
            attributeName="opacity"
            dur={CYCLE_DURATION}
            repeatCount="indefinite"
            keyTimes="0; 0.03; 0.96; 1"
            values="0; 1; 1; 0"
          />

          <AerialCoachSvg
            beamGradId={beamGradId}
            shellGradId={shellGradId}
            shadowGradId={shadowGradId}
          />
        </g>
      </svg>
    </div>
  );
}

export function JourneyBackground() {
  return (
    <div
      aria-hidden="true"
      className="journey-bg pointer-events-none absolute inset-0"
    >
      {JOURNEY_PRESETS.map((preset) => (
        <JourneyCanvas key={preset.prefix} config={preset} />
      ))}
    </div>
  );
}
