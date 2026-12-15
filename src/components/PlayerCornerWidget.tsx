import React from 'react';
import { Player, PlayerColor, TurnPhase } from '../types/game';
import { PinPiece } from './PinPiece';
import { Dice } from './Dice';

interface PlayerCornerWidgetProps {
  player?: Player | null;
  isActive: boolean;
  diceValue: number;
  isRolling: boolean;
  turnPhase: TurnPhase;
  onRollDice: () => void;
  position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  canLocalControl?: boolean;
}

export const PlayerCornerWidget: React.FC<PlayerCornerWidgetProps> = ({
  player,
  isActive,
  diceValue,
  isRolling,
  turnPhase,
  onRollDice,
  position,
  canLocalControl,
}) => {
  if (!player) {
    return (
      <div className="h-16 sm:h-18 w-32 sm:w-36 rounded-2xl border-2 border-white/5 bg-slate-900/30 opacity-20 pointer-events-none" />
    );
  }

  const isPinLeft = position === 'top-left' || position === 'bottom-left';
  const allowedToRoll = canLocalControl !== undefined ? canLocalControl : !player.isAI;
  const canRoll = isActive && allowedToRoll && turnPhase === 'ROLL_DICE' && !isRolling;

  // Arrow orientation pointing towards the dice box
  // For bottom-left: die is on right side of widget, arrow points LEFT from outside widget (pointing at the die)
  // For bottom-right: die is on left side, arrow points RIGHT from outside widget
  // For top-left: die is on right side, arrow points LEFT
  // For top-right: die is on left side, arrow points RIGHT
  const arrowDirection = isPinLeft ? 'left' : 'right';

  const renderPinSection = () => (
    <div className="w-14 sm:w-16 h-full flex items-center justify-center p-1 relative overflow-hidden">
      {/* Subtle shine on badge */}
      <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-transparent pointer-events-none" />
      <PinPiece
        color={player.color}
        scale={0.78}
        className="drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]"
      />
    </div>
  );

  const renderDiceSection = () => (
    <div
      onClick={() => {
        if (canRoll) onRollDice();
      }}
      className={`w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-gradient-to-b from-[#f8e5e5] to-[#ebd4d4] border-2 border-[#d9b8b8] shadow-[inset_0_3px_5px_rgba(0,0,0,0.35),0_1px_2px_rgba(255,255,255,0.4)] flex items-center justify-center relative ${
        canRoll ? 'cursor-pointer hover:scale-105 active:scale-95' : ''
      }`}
    >
      {isActive ? (
        <div className="w-11 h-11 sm:w-13 sm:h-13 flex items-center justify-center">
          <Dice
            value={diceValue}
            isRolling={isRolling}
            canRoll={canRoll}
            onRoll={canRoll ? onRollDice : undefined}
            size="sm"
          />
        </div>
      ) : (
        <div className="w-full h-full flex items-center justify-center opacity-20">
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg border-2 border-black/30 border-dashed" />
        </div>
      )}
    </div>
  );

  return (
    <div className="relative flex items-center select-none">
      {/* 3D Yellow Pointer Arrow pointing towards dice box when active (Right arrow if dice is on right, Left arrow if on left) */}
      {isActive && arrowDirection === 'right' && (
        <div className="mr-1.5 sm:mr-2 flex items-center animate-pulse pointer-events-none z-30">
          <svg
            viewBox="0 0 28 28"
            className="w-6 h-6 sm:w-8 sm:h-8 text-[#FFD200] filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]"
            fill="currentColor"
          >
            <path
              d="M8 4 L22 14 L8 24 Z"
              stroke="#B45309"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      )}

      {/* Main Corner Container: Gold Border, Deep Blue Gradient Interior */}
      <div
        className={`h-16 sm:h-18 p-1 rounded-2xl border-[3.5px] border-[#FFD200] bg-gradient-to-b from-[#1855b5] via-[#124699] to-[#0a2e68] shadow-[0_6px_14px_rgba(0,0,0,0.6),inset_0_1px_2px_rgba(255,255,255,0.3)] flex items-center gap-1 transition-all ${
          isActive ? 'ring-2 ring-yellow-300 scale-102' : 'opacity-95'
        }`}
      >
        {isPinLeft ? (
          <>
            {renderPinSection()}
            {renderDiceSection()}
          </>
        ) : (
          <>
            {renderDiceSection()}
            {renderPinSection()}
          </>
        )}
      </div>

      {/* 3D Yellow Pointer Arrow pointing LEFT towards dice box (as in bottom-left in user screenshot) */}
      {isActive && arrowDirection === 'left' && (
        <div className="ml-1.5 sm:ml-2 flex items-center animate-pulse pointer-events-none z-30">
          <svg
            viewBox="0 0 28 28"
            className="w-6 h-6 sm:w-8 sm:h-8 text-[#FFD200] filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]"
            fill="currentColor"
          >
            <path
              d="M20 4 L6 14 L20 24 Z"
              stroke="#B45309"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      )}
    </div>
  );
};
