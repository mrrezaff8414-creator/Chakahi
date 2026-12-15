import React from 'react';
import { Player, PlayerColor } from '../types/game';
import { COLOR_CONFIG, toPersianDigits } from '../utils/boardLogic';

interface PlayerHudProps {
  players: Player[];
  activePlayerColor: PlayerColor;
  turnPhase: string;
}

export const PlayerHud: React.FC<PlayerHudProps> = ({
  players,
  activePlayerColor,
}) => {
  return (
    <div className="w-full max-w-xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-2 px-2 select-none">
      {players.map((player) => {
        const isCurrent = player.color === activePlayerColor;
        const cfg = COLOR_CONFIG[player.color];
        const finishedCount = player.pieces.filter((p) => p.isFinished || p.step === 56).length;
        const activeCount = player.pieces.filter((p) => p.step >= 0 && p.step <= 55).length;
        const inBaseCount = player.pieces.filter((p) => p.step === -1).length;

        return (
          <div
            key={`hud-${player.id}`}
            className={`relative p-2.5 rounded-xl border transition-all duration-200 flex flex-col justify-between
              ${
                isCurrent
                  ? 'bg-slate-800/95 border-amber-400 shadow-lg ring-2 ring-amber-400/40 -translate-y-0.5'
                  : 'bg-slate-900/70 border-slate-800 opacity-80'
              }
            `}
          >
            {/* Active Turn Indicator Strip */}
            {isCurrent && (
              <div
                className="absolute top-0 left-0 right-0 h-1 rounded-t-xl"
                style={{ backgroundColor: cfg.bgHex }}
              />
            )}

            {/* Header: Avatar, Name & AI Tag */}
            <div className="flex items-center gap-2">
              <div
                className="w-4 h-4 rounded-full border border-white/60 shadow-sm shrink-0"
                style={{ backgroundColor: cfg.bgHex }}
              />
              <div className="flex-1 min-w-0">
                <div className="text-xs font-bold text-white truncate flex items-center gap-1">
                  <span>{player.name}</span>
                  {player.rank && (
                    <span className="text-[10px] text-amber-300 font-bold bg-amber-950/60 px-1 rounded">
                      رتبه {toPersianDigits(player.rank)}
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-slate-400">
                  {player.isAI
                    ? `ربات (${player.difficulty === 'easy' ? 'آسان' : player.difficulty === 'medium' ? 'متوسط' : 'سخت'})`
                    : 'بازیکن'}
                </div>
              </div>
            </div>

            {/* Metrics */}
            <div className="mt-2 pt-1.5 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-300">
              <div className="flex items-center gap-1">
                <span className="text-slate-400">مقصد:</span>
                <span className="font-bold text-amber-400 font-mono">
                  {toPersianDigits(finishedCount)}/۴
                </span>
              </div>
              <div className="text-[10px] text-slate-400">
                زدن: <span className="text-emerald-400 font-bold">{toPersianDigits(player.stats.captures)}</span>
              </div>
            </div>

            {/* In-Base / Active Pieces Pills */}
            <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
              <span>در میدان: {toPersianDigits(activeCount)}</span>
              <span>در خانه: {toPersianDigits(inBaseCount)}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
};
