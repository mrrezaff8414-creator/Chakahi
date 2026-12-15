import React from 'react';
import { X, Award, Flame, Dices, Swords, History } from 'lucide-react';
import { OverallStats, PlayerColor } from '../types/game';
import { COLOR_CONFIG, toPersianDigits } from '../utils/boardLogic';
import { soundManager } from '../utils/audio';

interface StatsModalProps {
  isOpen: boolean;
  stats: OverallStats;
  onClose: () => void;
}

export const StatsModal: React.FC<StatsModalProps> = ({ isOpen, stats, onClose }) => {
  if (!isOpen) return null;

  const colors: PlayerColor[] = ['red', 'green', 'yellow', 'blue'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-lg max-h-[90vh] bg-slate-900 border border-slate-700 rounded-3xl p-6 shadow-2xl overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">آمار و افتخارات</h2>
              <p className="text-xs text-slate-400">رکوردهای ثبت‌شده در مسابقات منچ</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 3 Metric Cards */}
        <div className="mt-4 grid grid-cols-3 gap-2.5">
          <div className="p-3 rounded-2xl bg-slate-800/60 border border-slate-700/60 text-center">
            <Flame className="w-5 h-5 mx-auto text-amber-400 mb-1" />
            <div className="text-lg font-black text-white font-mono">
              {toPersianDigits(stats.gamesPlayed)}
            </div>
            <div className="text-[11px] text-slate-400">بازی‌ها</div>
          </div>

          <div className="p-3 rounded-2xl bg-slate-800/60 border border-slate-700/60 text-center">
            <Swords className="w-5 h-5 mx-auto text-rose-400 mb-1" />
            <div className="text-lg font-black text-white font-mono">
              {toPersianDigits(stats.totalCaptures)}
            </div>
            <div className="text-[11px] text-slate-400">زدن مهره</div>
          </div>

          <div className="p-3 rounded-2xl bg-slate-800/60 border border-slate-700/60 text-center">
            <Dices className="w-5 h-5 mx-auto text-emerald-400 mb-1" />
            <div className="text-lg font-black text-white font-mono">
              {toPersianDigits(stats.totalSixes)}
            </div>
            <div className="text-[11px] text-slate-400">تاس‌های ۶</div>
          </div>
        </div>

        {/* Wins by Color */}
        <div className="mt-5 p-4 rounded-2xl bg-slate-800/60 border border-slate-700/60">
          <div className="text-xs font-bold text-slate-300 mb-3 flex items-center justify-between">
            <span>تعداد پیروزی‌ها بر اساس رنگ مهره</span>
            <span className="text-[10px] text-slate-500">مجموع بردها</span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {colors.map((c) => {
              const cfg = COLOR_CONFIG[c];
              const wins = stats.winsByColor[c] || 0;
              return (
                <div
                  key={`win-col-${c}`}
                  className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-center flex flex-col items-center"
                >
                  <div
                    className="w-3.5 h-3.5 rounded-full mb-1 border border-white/40"
                    style={{ backgroundColor: cfg.bgHex }}
                  />
                  <div className="text-xs font-bold text-white">{cfg.nameFa}</div>
                  <div className="text-xs font-black text-amber-400 font-mono mt-0.5">
                    {toPersianDigits(wins)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Match History */}
        <div className="mt-5">
          <div className="flex items-center gap-2 mb-3 text-xs font-bold text-slate-300">
            <History className="w-4 h-4 text-amber-400" />
            <span>تاریخچه آخرین بازی‌ها</span>
          </div>

          {stats.history.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-2xl">
              هنوز بازی تمام‌شده‌ای ثبت نشده است. اولین دست منچ را شروع کنید!
            </div>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {stats.history.map((item) => {
                const cfg = COLOR_CONFIG[item.winnerColor];
                return (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl bg-slate-800/40 border border-slate-800 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-3 h-3 rounded-full border border-white/40"
                        style={{ backgroundColor: cfg.bgHex }}
                      />
                      <div>
                        <div className="font-bold text-white">برنده: {item.winnerName}</div>
                        <div className="text-[10px] text-slate-400">
                          {toPersianDigits(item.playerCount)} نفره · {item.date}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-slate-300 text-[11px]">
                        زدن مهره: <span className="font-bold text-amber-400">{toPersianDigits(item.totalCaptures)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Close Button */}
        <div className="mt-6">
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer"
          >
            بستن
          </button>
        </div>
      </div>
    </div>
  );
};
