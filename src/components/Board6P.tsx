import React, { useMemo } from 'react';
import { BoardTheme, Piece, PinStyle, Player, PlayerColor } from '../types/game';
import { COLOR_CONFIG, GridCoord } from '../utils/boardLogic';
import {
  ARM_ANGLES_6P,
  ARM_ORDER_6P,
  CX_6P,
  CY_6P,
  R_HEX_6P,
  R_INNER_6P,
  getArmTileCenter6P,
  getArmTilePolygon6P,
  getBaseGeometry6P,
  getPieceCoord6P,
} from '../utils/boardLogic6P';
import { PinPiece } from './PinPiece';
import { Piece3D } from './Piece3D';
import { Dice } from './Dice';

interface Board6PProps {
  players: Player[];
  activePlayerColor: PlayerColor;
  movablePieceIds: number[];
  onPieceClick: (pieceId: number) => void;
  movingPieceId: number | null;
  movingStepPosition: GridCoord | null;
  pinStyle?: PinStyle;
  boardTheme?: BoardTheme;
  diceValue?: number;
  isRolling?: boolean;
  canRoll?: boolean;
  onRollDice?: () => void;
}

const toPoints = (pts: GridCoord[]) => pts.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');

export const Board6P: React.FC<Board6PProps> = ({
  players,
  activePlayerColor,
  movablePieceIds,
  onPieceClick,
  movingPieceId,
  movingStepPosition,
  pinStyle = 'pin',
  boardTheme = 'classic',
  diceValue = 1,
  isRolling = false,
  canRoll = false,
  onRollDice,
}) => {
  // Precompute static 6-player board SVG geometry
  const geometry = useMemo(() => {
    const innerHexPts: GridCoord[] = [];
    for (let i = 0; i < 6; i++) {
      const a = ARM_ANGLES_6P[ARM_ORDER_6P[i]] - Math.PI / 6;
      innerHexPts.push({
        x: CX_6P + R_INNER_6P * Math.cos(a),
        y: CY_6P + R_INNER_6P * Math.sin(a),
      });
    }

    const goalTrapezoids = ARM_ORDER_6P.map((color) => {
      const theta = ARM_ANGLES_6P[color];
      const a1 = theta - Math.PI / 6;
      const a2 = theta + Math.PI / 6;
      return {
        color,
        points: [
          { x: CX_6P + R_INNER_6P * Math.cos(a1), y: CY_6P + R_INNER_6P * Math.sin(a1) },
          { x: CX_6P + R_HEX_6P * Math.cos(a1), y: CY_6P + R_HEX_6P * Math.sin(a1) },
          { x: CX_6P + R_HEX_6P * Math.cos(a2), y: CY_6P + R_HEX_6P * Math.sin(a2) },
          { x: CX_6P + R_INNER_6P * Math.cos(a2), y: CY_6P + R_INNER_6P * Math.sin(a2) },
        ],
      };
    });

    const bases = ARM_ORDER_6P.map((color) => ({
      color,
      ...getBaseGeometry6P(color),
    }));

    return { innerHexPts, goalTrapezoids, bases };
  }, []);

  // Group active track/home/goal pieces by coordinate for clean stacking offsets
  const trackPiecesByCoord = useMemo(() => {
    const map = new Map<string, { piece: Piece; player: Player; coord: GridCoord }[]>();
    players.forEach((player) => {
      player.pieces.forEach((piece) => {
        const isCurrentMoving = movingPieceId === piece.id && player.color === activePlayerColor;
        if (piece.step >= 0 || (isCurrentMoving && movingStepPosition)) {
          const coord =
            isCurrentMoving && movingStepPosition
              ? movingStepPosition
              : getPieceCoord6P(player.color, piece.step, piece.id);
          const key = `${coord.x.toFixed(0)},${coord.y.toFixed(0)}`;
          if (!map.has(key)) map.set(key, []);
          map.get(key)!.push({ piece, player, coord });
        }
      });
    });
    return map;
  }, [players, activePlayerColor, movingPieceId, movingStepPosition]);

  const activeCfg = COLOR_CONFIG[activePlayerColor];

  const outerRingFilter =
    boardTheme === 'diamond_vip'
      ? 'drop-shadow(0 0 18px rgba(56,189,248,0.65)) drop-shadow(0 0 6px rgba(255,210,0,0.55))'
      : boardTheme === 'royal'
      ? 'drop-shadow(0 0 12px rgba(255,210,0,0.45))'
      : boardTheme === 'emerald'
      ? 'drop-shadow(0 0 12px rgba(52,211,153,0.45))'
      : 'drop-shadow(0 12px 24px rgba(0,0,0,0.55))';

  const VB_MIN = 48;
  const VB_SIZE = 504;

  return (
    <div
      dir="ltr"
      className="relative w-full max-w-[540px] aspect-square mx-auto select-none"
      style={{ filter: outerRingFilter }}
    >
      <svg viewBox={`${VB_MIN} ${VB_MIN} ${VB_SIZE} ${VB_SIZE}`} className="w-full h-full overflow-visible">
        <defs>
          <radialGradient id="hexCenterDark" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#020617" />
          </radialGradient>
        </defs>

        {/* 1. 6 Rectangular 6x3 Arms */}
        {ARM_ORDER_6P.map((color) => {
          const cfg = COLOR_CONFIG[color];
          const thetaDeg = (ARM_ANGLES_6P[color] * 180) / Math.PI;
          const isTurn = color === activePlayerColor;

          return (
            <g key={`arm-6p-${color}`}>
              {[0, 1, 2, 3, 4, 5].map((col) =>
                ([-1, 0, 1] as const).map((lane) => {
                  const pts = getArmTilePolygon6P(color, col, lane);
                  const center = getArmTileCenter6P(color, col, lane);

                  const isStartTile = lane === 1 && col === 1;
                  const isHomeTile = lane === 0 && col >= 1;
                  const isEntryArrow = lane === 0 && col === 0;
                  const isStarTile = lane === -1 && col === 2;

                  const fill =
                    isStartTile || isHomeTile ? cfg.bgHex : '#FFFFFF';

                  return (
                    <g key={`tile-${color}-${col}-${lane}`}>
                      <polygon
                        points={toPoints(pts)}
                        fill={fill}
                        stroke="#0F172A"
                        strokeWidth={1.3}
                      />

                      {/* Active player's start tile subtle pulse highlight */}
                      {isStartTile && isTurn && (
                        <circle
                          cx={center.x}
                          cy={center.y}
                          r={4}
                          fill="#FFFFFF"
                          opacity={0.85}
                        />
                      )}

                      {/* Home-lane entry arrow pointing inward toward center */}
                      {isEntryArrow && (
                        <g
                          transform={`translate(${center.x}, ${center.y}) rotate(${thetaDeg + 180})`}
                        >
                          <line
                            x1="-7"
                            y1="0"
                            x2="7"
                            y2="0"
                            stroke={cfg.bgHex}
                            strokeWidth="2.8"
                            strokeLinecap="round"
                          />
                          <polyline
                            points="2,-5 8,0 2,5"
                            fill="none"
                            stroke={cfg.bgHex}
                            strokeWidth="2.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </g>
                      )}

                      {/* Safe Star (5-pointed white star with black outline) */}
                      {isStarTile && (
                        <g transform={`translate(${center.x}, ${center.y})`}>
                          <polygon
                            points="0,-10 2.9,-3.3 10,-2.6 4.6,2.2 6.2,9.2 0,5.5 -6.2,9.2 -4.6,2.2 -10,-2.6 -2.9,-3.3"
                            fill="#FFFFFF"
                            stroke="#0F172A"
                            strokeWidth="1.4"
                            strokeLinejoin="round"
                          />
                        </g>
                      )}
                    </g>
                  );
                })
              )}
            </g>
          );
        })}

        {/* 2. 6 Equilateral Colored Triangular Bases + White Inner Triangles + Sockets + Name Tabs */}
        {geometry.bases.map((b) => {
          const cfg = COLOR_CONFIG[b.color];
          const player = players.find((p) => p.color === b.color);
          const isTurn = b.color === activePlayerColor;

          return (
            <g key={`base-6p-${b.color}`}>
              {/* Outer Colored Player Name Tab */}
              <polygon
                points={toPoints(b.tabPolygon)}
                fill={cfg.bgHex}
                stroke={isTurn ? '#FFD200' : '#0F172A'}
                strokeWidth={isTurn ? 2.6 : 1.8}
              />
              <text
                x={b.labelCenter.x}
                y={b.labelCenter.y}
                textAnchor="middle"
                dominantBaseline="central"
                transform={`rotate(${b.labelAngleDeg}, ${b.labelCenter.x}, ${b.labelCenter.y})`}
                fill="#FFFFFF"
                stroke="#0F172A"
                strokeWidth="2.4"
                paintOrder="stroke"
                fontSize="11.5"
                fontWeight="900"
              >
                {player?.name || cfg.playerLabel}
              </text>

              {/* Colored Equilateral Triangle Base */}
              <polygon
                points={toPoints(b.outerTriangle)}
                fill={cfg.bgHex}
                stroke={isTurn ? '#FFFFFF' : '#0F172A'}
                strokeWidth={isTurn ? 3.2 : 2.2}
                strokeLinejoin="round"
              />

              {/* White Inner Triangle */}
              <polygon
                points={toPoints(b.whiteTriangle)}
                fill="#FFFFFF"
                stroke="#0F172A"
                strokeWidth={1.6}
                strokeLinejoin="round"
              />

              {/* 4 Concentric Circular Piece Sockets */}
              {b.sockets.map((sock, sIdx) => (
                <g key={`sock-${b.color}-${sIdx}`}>
                  <circle
                    cx={sock.x}
                    cy={sock.y}
                    r={11.5}
                    fill={cfg.bgHex}
                    stroke="#0F172A"
                    strokeWidth={1.3}
                  />
                  <circle
                    cx={sock.x}
                    cy={sock.y}
                    r={6.2}
                    fill={cfg.darkHex}
                    stroke="#0F172A"
                    strokeWidth={0.9}
                  />
                </g>
              ))}
            </g>
          );
        })}

        {/* 3. 6 Colored Center Goal Trapezoids */}
        {geometry.goalTrapezoids.map((g) => {
          const cfg = COLOR_CONFIG[g.color];
          return (
            <polygon
              key={`goal-trap-${g.color}`}
              points={toPoints(g.points)}
              fill={cfg.bgHex}
              stroke="#0F172A"
              strokeWidth={2}
              strokeLinejoin="round"
            />
          );
        })}

        {/* 4. Dark Center Hexagon Hub */}
        <polygon
          points={toPoints(geometry.innerHexPts)}
          fill="url(#hexCenterDark)"
          stroke={activeCfg.bgHex}
          strokeWidth={3.5}
          strokeLinejoin="round"
        />
      </svg>

      {/* Center Interactive Die inside the Dark Center Hexagon */}
      <div
        onClick={() => {
          if (canRoll && onRollDice) onRollDice();
        }}
        style={{
          left: '50%',
          top: '50%',
          transform: 'translate(-50%, -50%)',
        }}
        className={`absolute z-20 w-12 h-12 sm:w-14 sm:h-14 rounded-xl flex items-center justify-center border-2 transition-all ${
          canRoll
            ? 'border-[#FFD200] bg-slate-900/90 shadow-[0_0_16px_rgba(255,210,0,0.6)] cursor-pointer hover:scale-105 active:scale-95'
            : 'border-white/25 bg-slate-900/75'
        }`}
      >
        <Dice
          value={diceValue}
          isRolling={isRolling}
          canRoll={canRoll}
          onRoll={canRoll ? onRollDice : undefined}
          size="sm"
        />
      </div>

      {/* 5. Base Pieces resting on the 4 Triangle Sockets */}
      {players.map((player) => {
        const isCurrentActive = player.color === activePlayerColor;
        const baseGeom = geometry.bases.find((b) => b.color === player.color);
        if (!baseGeom) return null;

        return [0, 1, 2, 3].map((socketIdx) => {
          const piece = player.pieces.find(
            (p) =>
              p.id === socketIdx &&
              p.step === -1 &&
              !(movingPieceId === p.id && player.color === activePlayerColor)
          );
          if (!piece) return null;

          const socketPos = baseGeom.sockets[socketIdx];
          const leftPct = ((socketPos.x - VB_MIN) / VB_SIZE) * 100;
          const topPct = ((socketPos.y - VB_MIN) / VB_SIZE) * 100;
          const isMovable = isCurrentActive && movablePieceIds.includes(piece.id);

          return (
            <div
              key={`base6p-${player.color}-${piece.id}`}
              onClick={() => {
                if (isMovable) onPieceClick(piece.id);
              }}
              style={{
                left: `${leftPct}%`,
                top: `${topPct}%`,
                transform: 'translate(-50%, -82%)',
                zIndex: isMovable ? 50 : 25,
              }}
              className={`absolute transition-transform ${
                isMovable ? 'cursor-pointer hover:scale-120 active:scale-95 animate-bounce' : 'cursor-default'
              }`}
            >
              {pinStyle === 'pawn3d' || pinStyle === 'crown_vip' ? (
                <Piece3D
                  color={piece.color}
                  isMovable={isMovable}
                  scale={0.62}
                  crowned={pinStyle === 'crown_vip'}
                />
              ) : (
                <PinPiece color={piece.color} isMovable={isMovable} scale={0.72} />
              )}
            </div>
          );
        });
      })}

      {/* 6. Active Pieces on 78-Tile Circuit / Home Stretch / Center Goal */}
      {Array.from(trackPiecesByCoord.entries()).map(([, items]) => {
        const count = items.length;
        return items.map(({ piece, player, coord }, index) => {
          const isCurrentActive = player.color === activePlayerColor;
          const isMovable = isCurrentActive && movablePieceIds.includes(piece.id);

          let offsetX = 0;
          let offsetY = 0;
          let pieceScale = 0.7;

          if (count > 1) {
            pieceScale = 0.56;
            const angle = (index / count) * 2 * Math.PI;
            offsetX = Math.cos(angle) * 6;
            offsetY = Math.sin(angle) * 6;
          }

          const leftPct = ((coord.x - VB_MIN) / VB_SIZE) * 100;
          const topPct = ((coord.y - VB_MIN) / VB_SIZE) * 100;

          return (
            <div
              key={`track6p-${player.color}-${piece.id}`}
              onClick={() => {
                if (isMovable) onPieceClick(piece.id);
              }}
              style={{
                left: `${leftPct}%`,
                top: `${topPct}%`,
                transform: `translate(-50%, -85%) translate(${offsetX}px, ${offsetY}px)`,
                zIndex: isMovable ? 60 : 35 + index,
              }}
              className={`absolute pointer-events-auto transition-all duration-200 ease-out ${
                isMovable ? 'cursor-pointer hover:scale-115 active:scale-95' : 'cursor-default'
              }`}
            >
              {pinStyle === 'pawn3d' || pinStyle === 'crown_vip' ? (
                <Piece3D
                  color={piece.color}
                  isMovable={isMovable}
                  scale={pieceScale * 0.85}
                  crowned={pinStyle === 'crown_vip'}
                />
              ) : (
                <PinPiece color={piece.color} isMovable={isMovable} scale={pieceScale} />
              )}
            </div>
          );
        });
      })}
    </div>
  );
};
