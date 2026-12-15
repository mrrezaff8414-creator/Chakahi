import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Trophy, RotateCcw, Home, Swords, Sparkles, Coins } from 'lucide-react';
import { Player } from '../types/game';
import { COLOR_CONFIG, toPersianDigits } from '../utils/boardLogic';
import { soundManager } from '../utils/audio';

interface VictoryModalProps {
  winner: Player;
  players: Player[];
  goalStep?: number;
  rewardCoins?: number;
  isBotMatch?: boolean;
  onPlayAgain: () => void;
  onGoHome: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  winner,
  players,
  goalStep = 56,
  rewardCoins = 0,
  isBotMatch = false,
  onPlayAgain,
  onGoHome,
}) => {
  const winnerCfg = COLOR_CONFIG[winner.color];

  useEffect(() => {
    soundManager.playWinFanfare();

    // Vibrant Ludo & Gold palette
    const colors = ['#EF4444', '#10B981', '#F59E0B', '#3B82F6', '#EC4899', '#8B5CF6', '#FFFFFF'];

    // 1. Initial Big Confetti Explosions from both sides
    confetti({
      particleCount: 80,
      angle: 60,
      spread: 70,
      origin: { x: 0, y: 0.7 },
      colors,
    });
    confetti({
      particleCount: 80,
      angle: 120,
      spread: 70,
      origin: { x: 1, y: 0.7 },
      colors,
    });

    // 2. Center Fireworks Burst with Stars
    setTimeout(() => {
      confetti({
        particleCount: 120,
        spread: 100,
        origin: { x: 0.5, y: 0.4 },
        colors,
        shapes: ['circle', 'square'],
        scalar: 1.2,
      });
    }, 400);

    // 3. Continuous Celebratory Rain of Confetti (بارش مداوم کاغذ رنگی)
    const rainInterval = setInterval(() => {
      // Shower from random horizontal positions at the top
      confetti({
        particleCount: 6,
        angle: 90,
        spread: 45,
        startVelocity: 15,
        gravity: 0.75,
        drift: (Math.random() - 0.5) * 1.5,
        ticks: 300,
        origin: {
          x: Math.random() * 0.8 + 0.1, // Spans 10% to 90% across the top
          y: -0.05,
        },
        colors,
        scalar: 1.1,
      });
    }, 120);

    // 4. Periodic side cannon bursts for extra spectacle
    const cannonInterval = setInterval(() => {
      const isLeft = Math.random() > 0.5;
      confetti({
        particleCount: 35,
        angle: isLeft ? 55 : 125,
        spread: 60,
        origin: { x: isLeft ? 0.05 : 0.95, y: 0.75 },
        colors,
      });
    }, 1500);

    return () => {
      clearInterval(rainInterval);
      clearInterval(cannonInterval);
      confetti.reset();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-md bg-slate-900 border-2 border-amber-400/90 rounded-3xl p-6 sm:p-8 shadow-[0_0_50px_rgba(251,191,36,0.35)] text-center overflow-hidden">
        {/* Glow backdrop matching winner */}
        <div
          className="absolute -top-24 left-1/2 -translate-x-1/2 w-72 h-72 rounded-full blur-3xl opacity-35 pointer-events-none"
          style={{ backgroundColor: winnerCfg.bgHex }}
        />

        {/* Big Golden Trophy */}
        <div className="relative z-10 mx-auto w-20 h-20 rounded-3xl bg-gradient-to-tr from-amber-500 via-yellow-300 to-amber-200 p-0.5 shadow-2xl flex items-center justify-center animate-bounce">
          <div className="w-full h-full rounded-[22px] bg-slate-950 flex items-center justify-center relative overflow-hidden">
            <Trophy className="w-10 h-10 text-amber-400 drop-shadow-md" />
            <Sparkles className="w-4 h-4 text-yellow-300 absolute top-2 right-2 animate-pulse" />
          </div>
        </div>

        {/* Title */}
        <div className="relative z-10 mt-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-400 text-xs font-black">
            <Sparkles className="w-3.5 h-3.5" />
            <span>پایان بازی • جشن پیروزی</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-black text-white mt-2">
            تبریک به {winner.name}!
          </h2>
          <p className="text-sm text-slate-300 mt-1">
            مهره‌های رنگ <span className="font-bold px-1.5 py-0.5 rounded text-white" style={{ backgroundColor: winnerCfg.bgHex }}>{winnerCfg.nameFa}</span> زودتر از همه به خانه امن پایانی رسیدند!
          </p>

          {isBotMatch && !winner.isAI && rewardCoins > 0 ? (
            <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-xs font-black">
              <Coins className="w-3.5 h-3.5 text-[#FFD200]" />
              <span>پاداش برد مقابل ربات: +{toPersianDigits(rewardCoins)} سکه و +۵۰ XP</span>
            </div>
          ) : !isBotMatch ? (
            <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-300 text-[11px] font-bold">
              <span>بازی دوستانه • بدون جایزه سکه</span>
            </div>
          ) : null}
        </div>

        {/* Player Stats / Podium */}
        <div className="relative z-10 mt-5 p-4 rounded-2xl bg-slate-800/80 border border-slate-700/80 text-right space-y-2.5 shadow-inner">
          <div className="text-xs font-bold text-slate-400 pb-1.5 border-b border-slate-700/60 flex items-center justify-between">
            <span>بازیکنان مسابقه</span>
            <span>مهره در مقصد</span>
          </div>

          {players.map((p) => {
            const cfg = COLOR_CONFIG[p.color];
            const finished = p.pieces.filter((pc) => pc.isFinished || pc.step === goalStep).length;
            const isWinner = p.id === winner.id;

            return (
              <div
                key={`vic-p-${p.id}`}
                className={`p-2.5 rounded-xl flex items-center justify-between text-xs transition-colors
                  ${isWinner ? 'bg-amber-500/15 border-2 border-amber-400/50 shadow-md' : 'bg-slate-900/60'}
                `}
              >
                <div className="flex items-center gap-2">
                  <div
                    className="w-4 h-4 rounded-full border-2 border-white/80 shadow-sm"
                    style={{ backgroundColor: cfg.bgHex }}
                  />
                  <span className="font-bold text-white text-sm">{p.name}</span>
                  {isWinner && (
                    <span className="text-[10px] bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 font-black px-2 py-0.5 rounded-full shadow">
                      قهرمان مسابقه
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-[11px] text-slate-400 flex items-center gap-1">
                    <Swords className="w-3.5 h-3.5 text-rose-400" />
                    <span>{toPersianDigits(p.stats.captures)} زده</span>
                  </div>
                  <span className="font-bold text-white text-sm font-mono">
                    {toPersianDigits(finished)}/۴
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Action Buttons */}
        <div className="relative z-10 mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              confetti.reset();
              soundManager.playClick();
              onPlayAgain();
            }}
            className="py-3 px-4 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-sm rounded-xl shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2 transition-all cursor-pointer hover:scale-102 active:scale-98"
          >
            <RotateCcw className="w-4 h-4" />
            <span>بازی مجدد</span>
          </button>

          <button
            type="button"
            onClick={() => {
              confetti.reset();
              soundManager.playClick();
              onGoHome();
            }}
            className="py-3 px-4 bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm rounded-xl border border-slate-700 flex items-center justify-center gap-2 transition-colors cursor-pointer hover:scale-102 active:scale-98"
          >
            <Home className="w-4 h-4" />
            <span>منوی اصلی</span>
          </button>
        </div>
      </div>
    </div>
  );
};
