import React from 'react';
import { PlayerColor } from '../types/game';

interface PinPieceProps {
  color: PlayerColor;
  isMovable?: boolean;
  scale?: number;
  className?: string;
}

const PIN_COLORS: Record<
  PlayerColor,
  {
    outerBorder: string;
    centerGradStart: string;
    centerGradEnd: string;
    ringColor: string;
    pedestalBorder: string;
  }
> = {
  yellow: {
    outerBorder: '#E5E7EB',
    centerGradStart: '#FDE047',
    centerGradEnd: '#CA8A04',
    ringColor: '#A16207',
    pedestalBorder: '#CA8A04',
  },
  red: {
    outerBorder: '#E5E7EB',
    centerGradStart: '#F87171',
    centerGradEnd: '#B91C1C',
    ringColor: '#991B1B',
    pedestalBorder: '#DC2626',
  },
  blue: {
    outerBorder: '#E5E7EB',
    centerGradStart: '#60A5FA',
    centerGradEnd: '#1D4ED8',
    ringColor: '#1E40AF',
    pedestalBorder: '#2563EB',
  },
  green: {
    outerBorder: '#E5E7EB',
    centerGradStart: '#4ADE80',
    centerGradEnd: '#15803D',
    ringColor: '#166534',
    pedestalBorder: '#16A34A',
  },
  orange: {
    outerBorder: '#E5E7EB',
    centerGradStart: '#FB923C',
    centerGradEnd: '#EA580C',
    ringColor: '#C2410C',
    pedestalBorder: '#F97316',
  },
  purple: {
    outerBorder: '#E5E7EB',
    centerGradStart: '#C084FC',
    centerGradEnd: '#9333EA',
    ringColor: '#7E22CE',
    pedestalBorder: '#A855F7',
  },
};

export const PinPiece: React.FC<PinPieceProps> = ({
  color,
  isMovable = false,
  scale = 1,
  className = '',
}) => {
  const p = PIN_COLORS[color];
  const uniqueId = `pin-${color}`;

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      style={{
        width: 32 * scale,
        height: 44 * scale,
        transformOrigin: 'bottom center',
      }}
    >
      {/* Movable Pulsing Ring */}
      {isMovable && (
        <div
          className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full border-2 border-amber-300 animate-ping opacity-90 pointer-events-none"
          style={{
            width: 28 * scale,
            height: 14 * scale,
          }}
        />
      )}

      {/* SVG Map-Pin Marker with realistic gradient, silver rim and glossy colored bubble */}
      <svg
        viewBox="0 0 60 84"
        className={`w-full h-full filter drop-shadow-[0_4px_6px_rgba(0,0,0,0.5)] transition-transform ${
          isMovable ? 'animate-bounce -translate-y-1' : ''
        }`}
      >
        <defs>
          {/* Inner Bubble Gradient */}
          <radialGradient id={`${uniqueId}-bubble`} cx="38%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.8" />
            <stop offset="25%" stopColor={p.centerGradStart} />
            <stop offset="100%" stopColor={p.centerGradEnd} />
          </radialGradient>

          {/* Silver Metallic Bevel */}
          <linearGradient id={`${uniqueId}-rim`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="40%" stopColor="#E5E7EB" />
            <stop offset="70%" stopColor="#9CA3AF" />
            <stop offset="100%" stopColor="#4B5563" />
          </linearGradient>

          {/* Pedestal Drop Ring */}
          <radialGradient id={`${uniqueId}-pedestal`} cx="50%" cy="50%" r="50%">
            <stop offset="40%" stopColor={p.ringColor} />
            <stop offset="80%" stopColor="#000000" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Concentric Pedestal Base Rings */}
        <ellipse cx="30" cy="78" rx="22" ry="5.5" fill={`url(#${uniqueId}-pedestal)`} />
        <ellipse cx="30" cy="76" rx="16" ry="4" fill="none" stroke={p.pedestalBorder} strokeWidth="2.5" opacity="0.8" />

        {/* Outer Teardrop Pin Shape (Silver Beveled Rim) */}
        <path
          d="M 30 74 C 18 52 8 40 8 26 C 8 13.8 17.8 4 30 4 C 42.2 4 52 13.8 52 26 C 52 40 42 52 30 74 Z"
          fill={`url(#${uniqueId}-rim)`}
          stroke="#374151"
          strokeWidth="1.5"
        />

        {/* Inner Shiny Core Hole */}
        <circle cx="30" cy="26" r="16.5" fill="#1F2937" opacity="0.85" />

        {/* Glossy Colored Bubble */}
        <circle cx="30" cy="26" r="15" fill={`url(#${uniqueId}-bubble)`} />

        {/* Specular Highlight Glint on Bubble */}
        <ellipse
          cx="26"
          cy="20"
          rx="5"
          ry="3"
          transform="rotate(-25 26 20)"
          fill="#FFFFFF"
          opacity="0.85"
        />
      </svg>
    </div>
  );
};
