import React, { useMemo } from 'react';
import { BoardTheme, Piece, PinStyle, Player, PlayerColor } from '../types/game';
import {
  COLOR_CONFIG,
  GridCoord,
  getPieceCoord,
} from '../utils/boardLogic';
import { PinPiece } from './PinPiece';
import { Piece3D } from './Piece3D';

interface BoardProps {
  players: Player[];
  activePlayerColor: PlayerColor;
  movablePieceIds: number[];
  onPieceClick: (pieceId: number) => void;
  movingPieceId: number | null;
  movingStepPosition: GridCoord | null;
  pinStyle?: PinStyle;
  boardTheme?: BoardTheme;
}

export const Board: React.FC<BoardProps> = ({
  players,
  activePlayerColor,
  movablePieceIds,
  onPieceClick,
  movingPieceId,
  movingStepPosition,
  pinStyle = 'pin',
  boardTheme = 'classic',
}) => {
  // Tile features on 15x15 board matching the user screenshot:
  // - 4 Starts (solid color tiles with exit direction)
  // - 4 Inward entrance arrows (white tiles with colored arrows)
  // - 4 Stars (clean white 5-pointed stars with dark outlines)
  const tileFeatures = useMemo(() => {
    const map = new Map<
      string,
      | { type: 'star' }
      | { type: 'start'; color: PlayerColor }
      | { type: 'arrow'; color: PlayerColor; symbol: string }
    >();

    // 4 Safe Star squares:
    map.set('2,8', { type: 'star' });
    map.set('6,2', { type: 'star' });
    map.set('12,6', { type: 'star' });
    map.set('8,12', { type: 'star' });

    // 4 Start squares (solid colored cells matching screenshot):
    map.set('1,6', { type: 'start', color: 'green' });
    map.set('8,1', { type: 'start', color: 'yellow' });
    map.set('13,8', { type: 'start', color: 'blue' });
    map.set('6,13', { type: 'start', color: 'red' });

    // 4 Home-Lane Entrance Arrow tiles (white tile with colored arrow pointing into home lane):
    // Green: (0, 7) points right -> into (1..5, 7)
    map.set('0,7', { type: 'arrow', color: 'green', symbol: '→' });
    // Yellow: (7, 0) points down ↓ into (7, 1..5)
    map.set('7,0', { type: 'arrow', color: 'yellow', symbol: '↓' });
    // Blue: (14, 7) points left ← into (13..9, 7)
    map.set('14,7', { type: 'arrow', color: 'blue', symbol: '←' });
    // Red: (7, 14) points up ↑ into (7, 13..9)
    map.set('7,14', { type: 'arrow', color: 'red', symbol: '↑' });

    return map;
  }, []);

  // Colored home-lane squares matching screenshot (arrows stay white):
  const getColoredCell = (x: number, y: number): PlayerColor | null => {
    // Green home lane (cols 1..5, row 7)
    if (y === 7 && x >= 1 && x <= 5) return 'green';
    // Yellow home lane (col 7, rows 1..5)
    if (x === 7 && y >= 1 && y <= 5) return 'yellow';
    // Blue home lane (cols 9..13, row 7)
    if (y === 7 && x >= 9 && x <= 13) return 'blue';
    // Red home lane (col 7, rows 9..13)
    if (x === 7 && y >= 9 && y <= 13) return 'red';

    return null;
  };

  // Group pieces on board (step >= 0) by coordinate
  const piecesByCoord = useMemo(() => {
    const map = new Map<string, { piece: Piece; player: Player }[]>();

    players.forEach((player) => {
      player.pieces.forEach((piece) => {
        const isCurrentMoving = movingPieceId === piece.id && player.color === activePlayerColor;
        if (piece.step >= 0 || (isCurrentMoving && movingStepPosition)) {
          const coord =
            isCurrentMoving && movingStepPosition
              ? movingStepPosition
              : getPieceCoord(player.color, piece.step, piece.id);

          const key = `${coord.x.toFixed(1)},${coord.y.toFixed(1)}`;
          if (!map.has(key)) {
            map.set(key, []);
          }
          map.get(key)!.push({ piece, player });
        }
      });
    });

    return map;
  }, [players, activePlayerColor, movingPieceId, movingStepPosition]);

  // Corner Base Quadrants (6x6 cells each) exactly matching screenshot:
  const renderQuadrant = (
    color: PlayerColor,
    colStart: number,
    rowStart: number,
    labelOrientation: 'left' | 'top' | 'right' | 'bottom'
  ) => {
    const player = players.find((p) => p.color === color);
    const cfg = COLOR_CONFIG[color];

    const quadColors: Record<
      PlayerColor,
      {
        bgHex: string;
        socketBorder: string;
        socketRing: string;
        pinClass: string;
      }
    > = {
      red: {
        bgHex: '#E52521',
        socketBorder: '#991B1B',
        socketRing: '#B91C1C',
        pinClass: 'text-red-600',
      },
      green: {
        bgHex: '#009A44',
        socketBorder: '#14532D',
        socketRing: '#15803D',
        pinClass: 'text-emerald-600',
      },
      yellow: {
        bgHex: '#FFD200',
        socketBorder: '#A16207',
        socketRing: '#CA8A04',
        pinClass: 'text-yellow-500',
      },
      blue: {
        bgHex: '#1EA7FD',
        socketBorder: '#0369A1',
        socketRing: '#0284C7',
        pinClass: 'text-sky-500',
      },
      orange: {
        bgHex: '#F97316',
        socketBorder: '#9A3412',
        socketRing: '#C2410C',
        pinClass: 'text-orange-500',
      },
      purple: {
        bgHex: '#A855F7',
        socketBorder: '#6B21A8',
        socketRing: '#7E22CE',
        pinClass: 'text-purple-500',
      },
    };

    const s = quadColors[color];
    const isCurrentTurn = color === activePlayerColor;

    // Upright horizontal label at top edge (Top-Left/Top-Right) or bottom edge (Bottom-Left/Bottom-Right)
    const isTop = labelOrientation === 'top';
    const labelWrapper = isTop
      ? 'absolute top-0.5 sm:top-1 left-1/2 -translate-x-1/2 flex items-center justify-center z-10'
      : 'absolute bottom-0.5 sm:bottom-1 left-1/2 -translate-x-1/2 flex items-center justify-center z-10';
    const quadPadClass = isTop
      ? 'pt-5 pb-2.5 px-3.5 sm:pt-6 sm:pb-3 sm:px-4'
      : 'pt-2.5 pb-5 px-3.5 sm:pt-3 sm:pb-6 sm:px-4';

    return (
      <div
        key={`quad-${color}`}
        style={{
          gridColumn: `${colStart} / span 6`,
          gridRow: `${rowStart} / span 6`,
          backgroundColor: s.bgHex,
        }}
        className={`w-full h-full relative ${quadPadClass} flex items-center justify-center border border-black/80 transition-all duration-300 ${
          isCurrentTurn ? 'ring-2 ring-white shadow-xl' : ''
        }`}
      >
        {/* Quadrant Outer Label */}
        <div className={labelWrapper}>
          <span
            className="text-white font-black text-[11px] sm:text-sm tracking-wide select-none whitespace-nowrap font-sans [text-shadow:_-1.5px_-1.5px_0_#000,_1.5px_-1.5px_0_#000,_-1.5px_1.5px_0_#000,_1.5px_1.5px_0_#000]"
          >
            {player?.name || cfg.playerLabel}
          </span>
        </div>

        {/* White Inner Yard with 4 Pin Sockets */}
        <div className="w-[82%] h-[82%] bg-white rounded-sm p-1.5 sm:p-2 grid grid-cols-2 grid-rows-2 place-items-center shadow-md relative border border-black/35">
          {[0, 1, 2, 3].map((idx) => {
            const pieceInBase = player?.pieces.find(
              (p) =>
                p.id === idx &&
                p.step === -1 &&
                !(movingPieceId === p.id && player.color === activePlayerColor)
            );
            const isMovable =
              pieceInBase &&
              player?.color === activePlayerColor &&
              movablePieceIds.includes(pieceInBase.id);

            return (
              <div
                key={`${color}-socket-${idx}`}
                className="w-8 h-8 sm:w-11 sm:h-11 rounded-full flex items-center justify-center relative"
              >
                {/* Concentric Base Circle Target matching screenshot */}
                <div
                  className="w-7 h-7 sm:w-9 sm:h-9 rounded-full border-2 flex items-center justify-center shadow-inner"
                  style={{
                    backgroundColor: s.bgHex,
                    borderColor: s.socketBorder,
                  }}
                >
                  <div
                    className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5 rounded-full border border-black/20"
                    style={{ backgroundColor: s.socketRing }}
                  />
                </div>

                {/* Pin piece resting on socket */}
                {pieceInBase && (
                  <div
                    onClick={() => {
                      if (isMovable) {
                        onPieceClick(pieceInBase.id);
                      }
                    }}
                    className={`absolute inset-0 flex items-center justify-center transition-transform ${
                      isMovable
                        ? 'cursor-pointer hover:scale-115 active:scale-95 animate-bounce z-20'
                        : 'cursor-default'
                    }`}
                  >
                    {pinStyle === 'pawn3d' || pinStyle === 'crown_vip' ? (
                      <Piece3D
                        color={color}
                        isMovable={isMovable}
                        scale={0.78}
                        crowned={pinStyle === 'crown_vip'}
                      />
                    ) : (
                      <PinPiece
                        color={color}
                        isMovable={isMovable}
                        scale={0.92}
                      />
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // Render a Single Tile on the 15x15 board
  const renderCell = (x: number, y: number) => {
    // Skip 4 corner bases (6x6 each)
    if ((x < 6 && y < 6) || (x > 8 && y < 6) || (x > 8 && y > 8) || (x < 6 && y > 8)) {
      return null;
    }
    // Skip 3x3 center
    if (x >= 6 && x <= 8 && y >= 6 && y <= 8) {
      return null;
    }

    const key = `${x},${y}`;
    const feat = tileFeatures.get(key);
    const coloredTrack = getColoredCell(x, y);

    let bgStyle = { backgroundColor: '#FFFFFF' };
    let content = null;
    let isActiveStart = false;

    if (coloredTrack) {
      bgStyle = { backgroundColor: COLOR_CONFIG[coloredTrack].bgHex };
    } else if (feat) {
      if (feat.type === 'start') {
        isActiveStart = feat.color === activePlayerColor;
        bgStyle = { backgroundColor: COLOR_CONFIG[feat.color].bgHex };

        content = (
          <div className="relative w-full h-full flex items-center justify-center">
            {isActiveStart && (
              <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5 sm:h-3 sm:w-3 z-30 pointer-events-none">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-90" />
                <span className="relative inline-flex rounded-full h-full w-full bg-white shadow-md border border-slate-900" />
              </span>
            )}
          </div>
        );
      } else if (feat.type === 'arrow') {
        // Home-lane entry arrow matching screenshot direction
        const rotation =
          feat.symbol === '→'
            ? 'rotate(0deg)'
            : feat.symbol === '↓'
            ? 'rotate(90deg)'
            : feat.symbol === '←'
            ? 'rotate(180deg)'
            : 'rotate(-90deg)';
        content = (
          <svg
            viewBox="0 0 24 24"
            className="w-4 h-4 sm:w-5 sm:h-5 select-none"
            style={{ color: COLOR_CONFIG[feat.color].bgHex, transform: rotation }}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="4" y1="12" x2="19" y2="12" />
            <polyline points="13 6 19 12 13 18" />
          </svg>
        );
      } else if (feat.type === 'star') {
        // Safe Star square matching screenshot: white 5-pointed star with black outline
        content = (
          <svg
            viewBox="0 0 24 24"
            className="w-5 h-5 sm:w-7 sm:h-7 text-black drop-shadow-sm select-none"
            fill="#FFFFFF"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
          </svg>
        );
      }
    }

    return (
      <div
        key={`cell-${x}-${y}`}
        style={{
          gridColumnStart: x + 1,
          gridRowStart: y + 1,
          ...bgStyle,
          ...(isActiveStart
            ? {
                boxShadow: `0 0 16px 4px ${COLOR_CONFIG[feat && feat.type === 'start' ? feat.color : 'red'].bgHex}, inset 0 0 8px rgba(255, 255, 255, 0.9)`,
                borderColor: '#FFFFFF',
                borderWidth: '2px',
                zIndex: 20,
              }
            : {}),
        }}
        className={`w-full h-full border border-black/70 flex items-center justify-center relative transition-all ${
          isActiveStart ? 'animate-activeStart' : ''
        }`}
      >
        {content}
      </div>
    );
  };

  // Center 3x3 Triangles meeting at exact center point (7.5, 7.5):
  const renderCenterGoal = () => {
    return (
      <div
        style={{
          gridColumn: '7 / span 3',
          gridRow: '7 / span 3',
        }}
        className="relative w-full h-full border border-black/80 overflow-hidden bg-white"
      >
        {/* Left: Green triangle (meets Green home lane on Left arm) */}
        <div
          className="absolute inset-0 bg-[#009A44]"
          style={{ clipPath: 'polygon(0 0, 0 100%, 50% 50%)' }}
        />
        {/* Top: Yellow triangle (meets Yellow home lane on Top arm) */}
        <div
          className="absolute inset-0 bg-[#FFD200]"
          style={{ clipPath: 'polygon(0 0, 100% 0, 50% 50%)' }}
        />
        {/* Right: Blue triangle (meets Blue home lane on Right arm) */}
        <div
          className="absolute inset-0 bg-[#1EA7FD]"
          style={{ clipPath: 'polygon(100% 0, 100% 100%, 50% 50%)' }}
        />
        {/* Bottom: Red triangle (meets Red home lane on Bottom arm) */}
        <div
          className="absolute inset-0 bg-[#E52521]"
          style={{ clipPath: 'polygon(0 100%, 100% 100%, 50% 50%)' }}
        />
      </div>
    );
  };

  const frameClass =
    boardTheme === 'diamond_vip'
      ? 'border-[5px] border-sky-300 ring-4 ring-[#FFD200]/70 shadow-[0_0_28px_rgba(56,189,248,0.65)]'
      : boardTheme === 'royal'
      ? 'border-[5px] border-[#FFD200] ring-2 ring-amber-600/60'
      : boardTheme === 'emerald'
      ? 'border-[5px] border-emerald-400 ring-2 ring-emerald-700/60'
      : 'border-2 border-black/90';

  return (
    <div dir="ltr" className={`relative w-full max-w-[540px] aspect-square mx-auto shadow-2xl ${frameClass} bg-white select-none`}>
      {/* 15x15 Standard CSS Grid (explicit LTR so x=0 is always Left and x=14 is always Right) */}
      <div
        dir="ltr"
        style={{
          gridTemplateColumns: 'repeat(15, minmax(0, 1fr))',
          gridTemplateRows: 'repeat(15, minmax(0, 1fr))',
        }}
        className="relative w-full h-full grid"
      >
        {/* 4 Corner Bases strictly matching the uploaded screenshot:
            Top-Left: Green
            Top-Right: Yellow
            Bottom-Left: Red (Player 1 / You)
            Bottom-Right: Blue
        */}
        {renderQuadrant('green', 1, 1, 'top')}
        {renderQuadrant('yellow', 10, 1, 'top')}
        {renderQuadrant('red', 1, 10, 'bottom')}
        {renderQuadrant('blue', 10, 10, 'bottom')}

        {/* 4 Center Triangles */}
        {renderCenterGoal()}

        {/* 52 Circuit & Home Tiles */}
        {Array.from({ length: 15 }, (_, y) =>
          Array.from({ length: 15 }, (_, x) => renderCell(x, y))
        )}

        {/* Render 3D Map-Pin Pieces on the board */}
        {Array.from(piecesByCoord.entries()).map(([coordKey, pieceItems]) => {
          return pieceItems.map((item, index) => {
            const { piece, player } = item;
            const isCurrentMoving = movingPieceId === piece.id && player.color === activePlayerColor;
            const targetCoord =
              isCurrentMoving && movingStepPosition
                ? movingStepPosition
                : getPieceCoord(player.color, piece.step, piece.id);

            const isMovable =
              player.color === activePlayerColor && movablePieceIds.includes(piece.id);

            // Stacking offset when multiple pieces share the same square
            const count = pieceItems.length;
            let offsetX = 0;
            let offsetY = 0;
            let pieceScale = 0.95;

            if (count > 1) {
              pieceScale = 0.78;
              const angle = (index / count) * 2 * Math.PI;
              offsetX = Math.cos(angle) * 7;
              offsetY = Math.sin(angle) * 7;
            }

            const cellPercent = 100 / 15;
            const posX = targetCoord.x * cellPercent + cellPercent / 2;
            const posY = targetCoord.y * cellPercent + cellPercent / 2;

            return (
              <div
                key={`piece-${piece.color}-${piece.id}`}
                onClick={() => {
                  if (isMovable) {
                    onPieceClick(piece.id);
                  }
                }}
                style={{
                  left: `${posX}%`,
                  top: `${posY}%`,
                  transform: `translate(-50%, -85%) translate(${offsetX}px, ${offsetY}px)`,
                  zIndex: isMovable ? 50 : 30 + index,
                }}
                className={`absolute pointer-events-auto transition-all duration-200 ease-out flex items-center justify-center
                  ${isMovable ? 'cursor-pointer' : 'cursor-default'}
                `}
              >
                {pinStyle === 'pawn3d' || pinStyle === 'crown_vip' ? (
                  <Piece3D
                    color={piece.color}
                    isMovable={isMovable}
                    scale={pieceScale * 0.85}
                    crowned={pinStyle === 'crown_vip'}
                  />
                ) : (
                  <PinPiece
                    color={piece.color}
                    isMovable={isMovable}
                    scale={pieceScale}
                  />
                )}
              </div>
            );
          });
        })}
      </div>
    </div>
  );
};
