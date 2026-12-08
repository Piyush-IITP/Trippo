'use client';

import * as React from 'react';

interface AerialCoachSvgProps {
  beamGradId: string;
  shellGradId: string;
  shadowGradId: string;
}

/** Aerial top-down 3D tour coach centered around (0,0) facing +X. */
export function AerialCoachSvg({
  beamGradId,
  shellGradId,
  shadowGradId,
}: AerialCoachSvgProps) {
  return (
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
      <polygon points="20,3 72,1 72,20 20,6.5" fill={`url(#${beamGradId})`} />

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

      {/* Panoramic curved wrap-around front windshield */}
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

      {/* Dual roof AC pods & central skylight hatch */}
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
      <circle cx="-21.5" cy="-6.5" r="1.3" fill="rgba(248, 113, 113, 0.95)" />
      <circle cx="-21.5" cy="6.5" r="1.3" fill="rgba(248, 113, 113, 0.95)" />
    </g>
  );
}
