'use client';

import * as React from 'react';
import type { LandmarkKind } from './journey-presets';

export function JourneyLandmarkGlyph({ kind }: { kind: LandmarkKind }) {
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
