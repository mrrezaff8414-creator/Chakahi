import React from 'react';
import { PlayerColor } from '../types/game';

interface Piece3DProps {
  color: PlayerColor;
  isMovable?: boolean;
  scale?: number;
  className?: string;
  crowned?: boolean;
}

const COLOR_PALETTES: Record<
  PlayerColor,
  {
    headLight: string;
    headMid: string;
    headDark: string;
    bodyLight: string;
    bodyMid: string;
    bodyDark: string;
    rimLight: string;
    rimDark: string;
  }
> = {
  red: {
    headLight: '#FFA4A4',
    headMid: '#DC2626',
    headDark: '#7F1D1D',
    bodyLight: '#EF4444',
    bodyMid: '#B91C1C',
    bodyDark: '#550F0F',
    rimLight: '#F87171',
    rimDark: '#450A0A',
  },
  green: {
    headLight: '#86EFAC',
    headMid: '#16A34A',
    headDark: '#14532D',
    bodyLight: '#22C55E',
    bodyMid: '#15803D',
    bodyDark: '#0A331A',
    rimLight: '#4ADE80',
    rimDark: '#052E16',
  },
  yellow: {
    headLight: '#FEF08A',
    headMid: '#EAB308',
    headDark: '#854D0E',
    bodyLight: '#FBBF24',
    bodyMid: '#CA8A04',
    bodyDark: '#663C00',
    rimLight: '#FDE047',
    rimDark: '#522E00',
  },
  blue: {
    headLight: '#93C5FD',
    headMid: '#2563EB',
    headDark: '#1E3A8A',
    bodyLight: '#3B82F6',
    bodyMid: '#1D4ED8',
    bodyDark: '#0F2360',
    rimLight: '#60A5FA',
    rimDark: '#0A1845',
  },
  orange: {
    headLight: '#FDBA74',
    headMid: '#EA580C',
    headDark: '#7C2D12',
    bodyLight: '#F97316',
    bodyMid: '#C2410C',
    bodyDark: '#501B0B',
    rimLight: '#FB923C',
    rimDark: '#431407',
  },
  purple: {
    headLight: '#D8B4FE',
    headMid: '#9333EA',
    headDark: '#581C87',
    bodyLight: '#A855F7',
    bodyMid: '#7E22CE',
    bodyDark: '#3B0764',
    rimLight: '#C084FC',
    rimDark: '#2E1065',
  },
};

export const Piece3D: React.FC<Piece3DProps> = ({
  color,
  isMovable = false,
  scale = 1,
  className = '',
  crowned = false,
}) => {
  const p = COLOR_PALETTES[color];
  const uniqueId = `piece-${color}`;

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none transition-transform duration-200 ${className}`}
      style={{
        width: 38 * scale,
        height: 48 * scale,
        transformOrigin: 'bottom center',
        filter: crowned ? 'drop-shadow(0 0 6px rgba(56,189,248,0.85))' : undefined,
      }}
    >
      {/* Drop Shadow underneath pawn */}
      <div
        className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-black/60 blur-[2px] pointer-events-none"
        style={{
          width: 28 * scale,
          height: 10 * scale,
        }}
      />

      {/* Movable Pulsing Ring */}
      {isMovable && (
        <div
          className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 rounded-full border-2 border-amber-300 animate-ping opacity-80 pointer-events-none"
          style={{
            width: 32 * scale,
            height: 14 * scale,
          }}
        />
      )}

      {/* 3D Pawn SVG */}
      <svg
        viewBox="0 0 100 130"
        className={`w-full h-full relative z-10 filter drop-shadow-md transition-transform ${
          isMovable ? 'animate-bounce -translate-y-1' : ''
        }`}
      >
        <defs>
          {/* Spherical Head Gradient */}
          <radialGradient id={`${uniqueId}-head`} cx="35%" cy="30%" r="65%">
            <stop offset="0%" stopColor={p.headLight} />
            <stop offset="45%" stopColor={p.headMid} />
            <stop offset="100%" stopColor={p.headDark} />
          </radialGradient>

          {/* Body Conical Gradient */}
          <linearGradient id={`${uniqueId}-body`} x1="20%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor={p.bodyLight} />
            <stop offset="50%" stopColor={p.bodyMid} />
            <stop offset="100%" stopColor={p.bodyDark} />
          </linearGradient>

          {/* Neck Ring Gradient */}
          <linearGradient id={`${uniqueId}-neck`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={p.headDark} />
            <stop offset="35%" stopColor={p.headLight} />
            <stop offset="70%" stopColor={p.headMid} />
            <stop offset="100%" stopColor={p.headDark} />
          </linearGradient>

          {/* Base Rim Gradient */}
          <linearGradient id={`${uniqueId}-rim`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={p.rimLight} />
            <stop offset="60%" stopColor={p.bodyMid} />
            <stop offset="100%" stopColor={p.rimDark} />
          </linearGradient>

          {/* Specular Highlight on Head */}
          <linearGradient id={`${uniqueId}-spec`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* 1. Base Stepped Pedestal */}
        <ellipse cx="50" cy="118" rx="42" ry="9" fill={p.rimDark} />
        <ellipse cx="50" cy="114" rx="40" ry="8.5" fill={`url(#${uniqueId}-rim)`} />
        <ellipse cx="50" cy="107" rx="34" ry="6" fill={`url(#${uniqueId}-neck)`} />

        {/* 2. Flared Waist / Body */}
        <path
          d="M 28 107 C 32 80, 36 60, 42 46 C 45 42, 55 42, 58 46 C 64 60, 68 80, 72 107 Z"
          fill={`url(#${uniqueId}-body)`}
        />

        {/* Body Highlight Ridge */}
        <path
          d="M 42 46 C 45 42, 51 42, 53 46 C 50 68, 47 90, 44 107 C 38 107, 36 100, 42 46 Z"
          fill="#FFFFFF"
          opacity="0.22"
        />

        {/* 3. Neck Ring Collar */}
        <ellipse cx="50" cy="44" rx="15" ry="4.5" fill={`url(#${uniqueId}-neck)`} />
        <ellipse cx="50" cy="42" rx="13" ry="3.5" fill={p.headLight} opacity="0.6" />

        {/* 4. Spherical Head */}
        <circle cx="50" cy="24" r="21" fill={`url(#${uniqueId}-head)`} />

        {/* Spherical Specular Glint */}
        <ellipse
          cx="42"
          cy="16"
          rx="8"
          ry="5.5"
          transform="rotate(-25 42 16)"
          fill={`url(#${uniqueId}-spec)`}
        />

        {/* VIP Diamond & Gold Crown when crowned */}
        {crowned && (
          <g transform="translate(50, 4)">
            <path
              d="M-16,4 L-20,-10 L-8,-2 L0,-14 L8,-2 L20,-10 L16,4 Z"
              fill="#FFD200"
              stroke="#78350F"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <polygon points="0,-10 5,-4 0,2 -5,-4" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="1" />
          </g>
        )}
      </svg>
    </div>
  );
};
