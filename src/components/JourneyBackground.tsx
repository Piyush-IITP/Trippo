'use client';

import * as React from 'react';

type LandmarkKind = 'hills' | 'hotels' | 'temples' | 'beaches';

interface StopPoint {
  kind: LandmarkKind;
  label: string;
  x: number;
  y: number;
  arriveT: string;
  leaveT: string;
}

interface JourneyConfig {
  prefix: 'wide' | 'medium' | 'tall';
  viewBox: string;
  wrapperClass: string;
  routePath: string;
  keyPoints: string;
  dashValues: string;
  startPos: { x: number; y: number };
  stops: StopPoint[];
}

const CYCLE_DURATION = '34s';
// Weighted smoothly to segment arc lengths: 0 -> HILLS(7%) -> TEMPLES(47%) -> HOTELS(62%) -> BEACHES(100%)
const KEY_TIMES = '0; 0.08; 0.15; 0.44; 0.51; 0.64; 0.71; 0.94; 1';
const KEY_SPLINES =
  '0.4 0 0.2 1; 0 0 1 1; 0.4 0 0.2 1; 0 0 1 1; 0.4 0 0.2 1; 0 0 1 1; 0.4 0 0.2 1; 0 0 1 1';

const JOURNEY_PRESETS: JourneyConfig[] = [
  {
    prefix: 'wide',
    viewBox: '0 0 1440 860',
    wrapperClass: 'hidden lg:flex',
    routePath:
      'M 35 430 C 75.2 433.5, 124.0 390.8, 105 350 C 81.8 300.2, 137.0 189.5, 195 205 C 257.8 221.8, 282.5 316.1, 255 375 C 221.2 447.5, 129.3 602.7, 150 680 C 166.8 742.8, 241.4 765.0, 295 720 C 356.3 668.6, 422.5 511.3, 390 455 C 345.0 377.1, 420.0 120.0, 515 120 C 625.0 120.0, 745.0 164.4, 710 225 C 682.5 272.6, 595.2 305.2, 590 365 C 585.2 419.8, 564.8 501.8, 515 525 C 456.1 552.5, 480.8 650.4, 535 660 C 589.2 669.6, 659.0 589.0, 705 635 C 758.0 688.0, 801.1 758.0, 875 745 C 943.9 732.8, 853.9 533.8, 840 455 C 824.4 366.4, 960.4 145.8, 1065 155 C 1159.6 163.3, 1243.0 262.0, 1190 315 C 1144.0 361.0, 1054.0 459.0, 1100 505 C 1146.0 551.0, 1165.0 695.0, 1235 695 C 1310.0 695.0, 1280.3 462.4, 1365 455',
    keyPoints: '0; 0.0698; 0.0698; 0.4668; 0.4668; 0.6287; 0.6287; 1; 1',
    dashValues: '1000; 930.2; 930.2; 533.2; 533.2; 371.3; 371.3; 0; 0',
    startPos: { x: 35, y: 430 },
    stops: [
      {
        kind: 'hills',
        label: 'HILLS',
        x: 195,
        y: 205,
        arriveT: '0.08',
        leaveT: '0.15',
      },
      {
        kind: 'temples',
        label: 'TEMPLES',
        x: 590,
        y: 365,
        arriveT: '0.44',
        leaveT: '0.51',
      },
      {
        kind: 'hotels',
        label: 'HOTELS',
        x: 875,
        y: 745,
        arriveT: '0.64',
        leaveT: '0.71',
      },
      {
        kind: 'beaches',
        label: 'BEACHES',
        x: 1365,
        y: 455,
        arriveT: '0.94',
        leaveT: '0.99',
      },
    ],
  },
  {
    prefix: 'medium',
    viewBox: '0 0 920 920',
    wrapperClass: 'hidden sm:flex lg:hidden',
    routePath:
      'M 30 460 C 66.4 463.2, 89.8 406.7, 75 375 C 56.0 334.2, 91.5 198.4, 135 210 C 183.3 222.9, 191.1 349.7, 170 395 C 142.5 453.9, 83.2 672.2, 100 735 C 112.9 783.3, 152.9 810.4, 195 775 C 244.8 733.2, 282.5 532.6, 255 485 C 217.5 420.0, 260.0 135.0, 335 135 C 420.0 135.0, 487.5 197.4, 460 245 C 437.5 284.0, 388.9 360.2, 385 405 C 381.1 449.8, 375.8 546.0, 335 565 C 289.7 586.1, 305.7 707.2, 350 715 C 394.3 722.8, 419.6 649.6, 455 685 C 497.4 727.4, 505.9 805.4, 565 795 C 619.2 785.4, 551.3 549.0, 540 485 C 527.0 411.1, 600.3 157.6, 685 165 C 759.7 171.5, 807.4 292.6, 765 335 C 729.6 370.4, 669.6 509.6, 705 545 C 740.4 580.4, 735.0 745.0, 790 745 C 850.0 745.0, 810.2 485.7, 875 480',
    keyPoints: '0; 0.0702; 0.0702; 0.4710; 0.4710; 0.6167; 0.6167; 1; 1',
    dashValues: '1000; 929.8; 929.8; 529.0; 529.0; 383.3; 383.3; 0; 0',
    startPos: { x: 30, y: 460 },
    stops: [
      {
        kind: 'hills',
        label: 'HILLS',
        x: 135,
        y: 210,
        arriveT: '0.08',
        leaveT: '0.15',
      },
      {
        kind: 'temples',
        label: 'TEMPLES',
        x: 385,
        y: 405,
        arriveT: '0.44',
        leaveT: '0.51',
      },
      {
        kind: 'hotels',
        label: 'HOTELS',
        x: 565,
        y: 795,
        arriveT: '0.64',
        leaveT: '0.71',
      },
      {
        kind: 'beaches',
        label: 'BEACHES',
        x: 875,
        y: 480,
        arriveT: '0.94',
        leaveT: '0.99',
      },
    ],
  },
  {
    prefix: 'tall',
    viewBox: '0 0 540 920',
    wrapperClass: 'flex sm:hidden',
    routePath:
      'M 20 460 C 54.1 463.0, 60.6 397.7, 50 375 C 36.5 346.0, 54.1 211.7, 85 220 C 118.8 229.1, 119.8 368.3, 105 400 C 86.0 440.8, 53.4 681.5, 65 725 C 74.1 758.8, 90.9 789.4, 120 765 C 154.5 736.1, 174.0 517.9, 155 485 C 129.0 440.0, 153.0 155.0, 205 155 C 265.0 155.0, 294.0 227.1, 275 260 C 259.0 287.7, 232.8 378.1, 230 410 C 227.2 441.9, 229.0 551.5, 200 565 C 168.3 579.8, 178.5 699.4, 210 705 C 241.5 710.6, 245.3 650.3, 270 675 C 299.7 704.7, 293.6 782.3, 335 775 C 372.4 768.4, 327.8 529.3, 320 485 C 311.0 433.8, 347.2 169.9, 405 175 C 456.8 179.5, 484.7 310.3, 455 340 C 430.3 364.7, 390.3 515.3, 415 540 C 439.7 564.7, 427.0 735.0, 465 735 C 507.0 735.0, 467.2 483.9, 512 480',
    keyPoints: '0; 0.0708; 0.0708; 0.4719; 0.4719; 0.6073; 0.6073; 1; 1',
    dashValues: '1000; 929.2; 929.2; 528.1; 528.1; 392.7; 392.7; 0; 0',
    startPos: { x: 20, y: 460 },
    stops: [
      {
        kind: 'hills',
        label: 'HILLS',
        x: 85,
        y: 220,
        arriveT: '0.08',
        leaveT: '0.15',
      },
      {
        kind: 'temples',
        label: 'TEMPLES',
        x: 230,
        y: 410,
        arriveT: '0.44',
        leaveT: '0.51',
      },
      {
        kind: 'hotels',
        label: 'HOTELS',
        x: 335,
        y: 775,
        arriveT: '0.64',
        leaveT: '0.71',
      },
      {
        kind: 'beaches',
        label: 'BEACHES',
        x: 512,
        y: 480,
        arriveT: '0.94',
        leaveT: '0.99',
      },
    ],
  },
];

function LandmarkGlyph({ kind }: { kind: LandmarkKind }) {
  switch (kind) {
    case 'hills':
      return (
        <g transform="translate(-22, -46)">
          <path
            d="M 25 14 A 7 7 0 0 1 38 14"
            fill="none"
            stroke="rgba(253, 230, 138, 0.75)"
            strokeWidth="1.3"
          />
          <path
            d="M 2 34 L 15 11 L 24 26 L 31 16 L 44 34 Z"
            fill="rgba(15, 23, 42, 0.65)"
            stroke="rgba(255, 255, 255, 0.85)"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M 11 19 L 15 16 L 19 19 M 28 21 L 31 19 L 34 21"
            fill="none"
            stroke="rgba(167, 243, 208, 0.8)"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
          <path
            d="M 6 34 L 8.5 28 L 11 34 M 36 34 L 38.5 29 L 41 34"
            fill="none"
            stroke="rgba(255,255,255,0.65)"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
        </g>
      );

    case 'hotels':
      return (
        <g transform="translate(-18, -48)">
          <line
            x1="18"
            y1="0"
            x2="18"
            y2="7"
            stroke="rgba(255,255,255,0.75)"
            strokeWidth="1.2"
          />
          <circle cx="18" cy="2" r="1.4" fill="rgba(253, 230, 138, 0.9)" />
          <rect
            x="9"
            y="7"
            width="18"
            height="4"
            rx="1"
            fill="rgba(15, 23, 42, 0.8)"
            stroke="rgba(255,255,255,0.8)"
            strokeWidth="1.3"
          />
          <rect
            x="5"
            y="11"
            width="26"
            height="27"
            rx="1.5"
            fill="rgba(15, 23, 42, 0.72)"
            stroke="rgba(255,255,255,0.85)"
            strokeWidth="1.5"
          />
          <rect
            x="9"
            y="15"
            width="4"
            height="3.5"
            rx="0.5"
            fill="rgba(253, 230, 138, 0.75)"
          />
          <rect
            x="16"
            y="15"
            width="4"
            height="3.5"
            rx="0.5"
            fill="rgba(253, 230, 138, 0.5)"
          />
          <rect
            x="23"
            y="15"
            width="4"
            height="3.5"
            rx="0.5"
            fill="rgba(253, 230, 138, 0.75)"
          />
          <rect
            x="9"
            y="22"
            width="4"
            height="3.5"
            rx="0.5"
            fill="rgba(253, 230, 138, 0.5)"
          />
          <rect
            x="16"
            y="22"
            width="4"
            height="3.5"
            rx="0.5"
            fill="rgba(253, 230, 138, 0.8)"
          />
          <rect
            x="23"
            y="22"
            width="4"
            height="3.5"
            rx="0.5"
            fill="rgba(253, 230, 138, 0.5)"
          />
          <path
            d="M 14 38 L 14 31 A 4 4 0 0 1 22 31 L 22 38"
            fill="rgba(167, 243, 208, 0.25)"
            stroke="rgba(255,255,255,0.85)"
            strokeWidth="1.2"
          />
        </g>
      );

    case 'temples':
      return (
        <g transform="translate(-20, -50)">
          <line
            x1="20"
            y1="1"
            x2="20"
            y2="7"
            stroke="rgba(253, 230, 138, 0.9)"
            strokeWidth="1.3"
          />
          <polygon points="20,1 27,3.5 20,6" fill="rgba(253, 230, 138, 0.85)" />
          <path
            d="M 11 21 C 12 13, 15 9, 20 7 C 25 9, 28 13, 29 21 Z"
            fill="rgba(15, 23, 42, 0.75)"
            stroke="rgba(255,255,255,0.85)"
            strokeWidth="1.4"
          />
          <line
            x1="13"
            y1="15"
            x2="27"
            y2="15"
            stroke="rgba(255,255,255,0.55)"
            strokeWidth="1"
          />
          <line
            x1="9"
            y1="21"
            x2="31"
            y2="21"
            stroke="rgba(255,255,255,0.8)"
            strokeWidth="1.3"
          />
          <path
            d="M 7 37 L 7 25 L 11 21 L 29 21 L 33 25 L 33 37 Z"
            fill="rgba(15, 23, 42, 0.75)"
            stroke="rgba(255,255,255,0.85)"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M 16 37 L 16 29 Q 20 24 24 29 L 24 37"
            fill="rgba(253, 230, 138, 0.28)"
            stroke="rgba(253, 230, 138, 0.9)"
            strokeWidth="1.3"
          />
          <line
            x1="4"
            y1="39"
            x2="36"
            y2="39"
            stroke="rgba(255,255,255,0.65)"
            strokeWidth="1.2"
          />
        </g>
      );

    case 'beaches':
      return (
        <g transform="translate(-22, -48)">
          <circle
            cx="32"
            cy="15"
            r="5.5"
            fill="rgba(253, 230, 138, 0.28)"
            stroke="rgba(253, 230, 138, 0.85)"
            strokeWidth="1.3"
          />
          <path
            d="M 15 36 Q 17 24 23 14"
            fill="none"
            stroke="rgba(255,255,255,0.88)"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M 23 14 Q 14 9 9 15 M 23 14 Q 16 6 14 11 M 23 14 Q 25 6 32 10 M 23 14 Q 32 12 35 19 M 23 14 Q 18 18 13 21"
            fill="none"
            stroke="rgba(167, 243, 208, 0.9)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M 6 37 Q 15 32 25 37"
            fill="rgba(15, 23, 42, 0.7)"
            stroke="rgba(255,255,255,0.75)"
            strokeWidth="1.2"
          />
          <path
            d="M 4 40 Q 11 37 18 40 T 32 40 T 42 40"
            fill="none"
            stroke="rgba(125, 211, 252, 0.85)"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
        </g>
      );
  }
}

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

        {/* Illuminated path trace locked behind moving aerial bus */}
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

        {/* Left Middle Departure Tick */}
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
                <LandmarkGlyph kind={stop.kind} />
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

        {/* Aerial Top-Down 3D Tour Bus Steering 360° Along Every Bend */}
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

          {/* Centered around (0,0) facing +X so rotate="auto" steers smoothly on all 360° map loops */}
          <g>
            {/* Elevated 3D ground contact shadow */}
            <ellipse
              cx="-1"
              cy="2.5"
              rx="27"
              ry="14"
              fill={`url(#${shadowGradId})`}
            />

            {/* Dual soft warm headlight cones ahead */}
            <polygon
              points="20,-6.5 72,-20 72,-1 20,-3"
              fill={`url(#${beamGradId})`}
            />
            <polygon
              points="20,3 72,1 72,20 20,6.5"
              fill={`url(#${beamGradId})`}
            />

            {/* Side wing mirrors near nose */}
            <rect
              x="12"
              y="-12.5"
              width="3.2"
              height="2"
              rx="0.8"
              fill="rgba(255,255,255,0.9)"
            />
            <rect
              x="12"
              y="10.5"
              width="3.2"
              height="2"
              rx="0.8"
              fill="rgba(255,255,255,0.9)"
            />

            {/* Outer beveled 3D coach body */}
            <rect
              x="-22"
              y="-10.5"
              width="44"
              height="21"
              rx="7"
              fill={`url(#${shellGradId})`}
              stroke="rgba(15, 23, 42, 0.35)"
              strokeWidth="0.9"
            />

            {/* Panoramic curved wrap-around front windshield (deep tint + specular gloss) */}
            <path
              d="M 11 -9 Q 20 -8.5 20.8 0 Q 20 8.5 11 9 L 8.5 6.8 Q 14.5 6.2 15 0 Q 14.5 -6.2 8.5 -6.8 Z"
              fill="rgba(15, 23, 42, 0.92)"
            />
            <path
              d="M 14 -5.5 Q 17.5 -2.5 17.5 1.5"
              fill="none"
              stroke="rgba(125, 211, 252, 0.6)"
              strokeWidth="1.1"
              strokeLinecap="round"
            />

            {/* Rear tinted glass bevel */}
            <rect
              x="-20.5"
              y="-7"
              width="3"
              height="14"
              rx="1.2"
              fill="rgba(15, 23, 42, 0.8)"
            />

            {/* Raised 3D metallic roof panel */}
            <rect
              x="-16"
              y="-8"
              width="25.5"
              height="16"
              rx="4"
              fill="rgba(255, 255, 255, 0.98)"
              stroke="rgba(148, 163, 184, 0.55)"
              strokeWidth="0.8"
            />

            {/* Roof luggage rails */}
            <line
              x1="-13.5"
              y1="-5.8"
              x2="7"
              y2="-5.8"
              stroke="rgba(100, 116, 139, 0.45)"
              strokeWidth="1"
              strokeLinecap="round"
            />
            <line
              x1="-13.5"
              y1="5.8"
              x2="7"
              y2="5.8"
              stroke="rgba(100, 116, 139, 0.45)"
              strokeWidth="1"
              strokeLinecap="round"
            />

            {/* Dual roof AC pods & central skylight hatch for subtle 3D roof depth */}
            <rect
              x="-12"
              y="-3.5"
              width="6"
              height="7"
              rx="1.5"
              fill="rgba(226, 232, 240, 0.95)"
              stroke="rgba(100, 116, 139, 0.4)"
              strokeWidth="0.7"
            />
            <rect
              x="-3"
              y="-3"
              width="5"
              height="6"
              rx="1"
              fill="rgba(30, 41, 59, 0.72)"
            />
            <rect
              x="4"
              y="-3.2"
              width="4"
              height="6.4"
              rx="1.2"
              fill="rgba(226, 232, 240, 0.95)"
              stroke="rgba(100, 116, 139, 0.4)"
              strokeWidth="0.7"
            />

            {/* Front amber headlight lenses */}
            <circle cx="21" cy="-6" r="1.4" fill="rgba(254, 240, 138, 1)" />
            <circle cx="21" cy="6" r="1.4" fill="rgba(254, 240, 138, 1)" />

            {/* Rear crimson tail-light embers */}
            <circle
              cx="-21.5"
              cy="-6.5"
              r="1.3"
              fill="rgba(248, 113, 113, 0.95)"
            />
            <circle
              cx="-21.5"
              cy="6.5"
              r="1.3"
              fill="rgba(248, 113, 113, 0.95)"
            />
          </g>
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
