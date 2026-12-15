import React, { useState } from 'react';
import { X, Users, Bot, Sparkles, Play, ShieldAlert } from 'lucide-react';
import { AIDifficulty, Player, PlayerColor } from '../types/game';
import { COLOR_CONFIG, toPersianDigits } from '../utils/boardLogic';
import { soundManager } from '../utils/audio';

interface GameSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartGame: (players: Player[]) => void;
  initialMode?: 'vs_ai' | 'pass_and_play' | 'custom';
}

interface PlayerDraft {
  name: string;
  color: PlayerColor;
  isAI: boolean;
  difficulty: AIDifficulty;
}

export const GameSetupModal: React.FC<GameSetupModalProps> = ({
  isOpen,
  onClose,
  onStartGame,
  initialMode = 'custom',
}) => {
  const [playerCount, setPlayerCount] = useState<number>(initialMode === 'pass_and_play' ? 2 : 4);

  const colors: PlayerColor[] = ['red', 'green', 'yellow', 'blue'];

  const [drafts, setDrafts] = useState<PlayerDraft[]>([
    { name: 'شما (قرمز)', color: 'red', isAI: false, difficulty: 'medium' },
    {
      name: initialMode === 'pass_and_play' ? 'بازیکن ۲' : 'ربات سبز',
      color: 'green',
      isAI: initialMode !== 'pass_and_play',
      difficulty: 'medium',
    },
    {
      name: initialMode === 'pass_and_play' ? 'بازیکن ۳' : 'ربات زرد',
      color: 'yellow',
      isAI: initialMode !== 'pass_and_play',
      difficulty: 'hard',
    },
    {
      name: initialMode === 'pass_and_play' ? 'بازیکن ۴' : 'ربات آبی',
      color: 'blue',
      isAI: initialMode !== 'pass_and_play',
      difficulty: 'easy',
    },
  ]);

  if (!isOpen) return null;

  const handlePlayerCountChange = (count: number) => {
    soundManager.playClick();
    setPlayerCount(count);
  };

  const handleUpdateDraft = (index: number, updates: Partial<PlayerDraft>) => {
    setDrafts((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], ...updates };
      return next;
    });
  };

  const handlePresetVsAI = (diff: AIDifficulty) => {
    soundManager.playClick();
    setPlayerCount(4);
    setDrafts([
      { name: 'شما (قرمز)', color: 'red', isAI: false, difficulty: 'medium' },
      { name: 'هوش مصنوعی ۱', color: 'green', isAI: true, difficulty: diff },
      { name: 'هوش مصنوعی ۲', color: 'yellow', isAI: true, difficulty: diff },
      { name: 'هوش مصنوعی ۳', color: 'blue', isAI: true, difficulty: diff },
    ]);
  };

  const handlePresetMultiplayer = (count: 2 | 3 | 4) => {
    soundManager.playClick();
    setPlayerCount(count);
    const newDrafts: PlayerDraft[] = [];
    for (let i = 0; i < 4; i++) {
      newDrafts.push({
        name: `بازیکن ${toPersianDigits(i + 1)}`,
        color: colors[i],
        isAI: false,
        difficulty: 'medium',
      });
    }
    setDrafts(newDrafts);
  };

  const handleConfirmStart = () => {
    soundManager.playClick();
    // Validate unique colors
    const activeDrafts = drafts.slice(0, playerCount);
    const colorSet = new Set(activeDrafts.map((d) => d.color));
    if (colorSet.size !== activeDrafts.length) {
      alert('لطفاً برای هر بازیکن یک رنگ متفاوت انتخاب کنید.');
      return;
    }

    const players: Player[] = activeDrafts.map((draft, idx) => ({
      id: `p-${idx + 1}-${Date.now()}`,
      name: draft.name.trim() || `بازیکن ${idx + 1}`,
      color: draft.color,
      isAI: draft.isAI,
      difficulty: draft.difficulty,
      pieces: [
        { id: 0, color: draft.color, step: -1, isFinished: false },
        { id: 1, color: draft.color, step: -1, isFinished: false },
        { id: 2, color: draft.color, step: -1, isFinished: false },
        { id: 3, color: draft.color, step: -1, isFinished: false },
      ],
      stats: {
        captures: 0,
        rolledSixes: 0,
        totalMoves: 0,
      },
    }));

    onStartGame(players);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-lg max-h-[92vh] bg-slate-900 border border-slate-700 rounded-3xl p-6 shadow-2xl overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">تنظیم و شروع مسابقه</h2>
              <p className="text-xs text-slate-400">تعداد بازیکنان، نام، رنگ و هوش مصنوعی</p>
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

        {/* Quick Presets */}
        <div className="mt-4">
          <div className="text-xs font-bold text-slate-300 mb-2">حالت‌های پرطرفدار سریع:</div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handlePresetVsAI('hard')}
              className="p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-right transition-colors cursor-pointer"
            >
              <div className="text-xs font-bold text-amber-400 flex items-center gap-1">
                <Bot className="w-3.5 h-3.5" />
                <span>ربات‌های سخت</span>
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">شما مقابل ۳ AI قوی</div>
            </button>

            <button
              type="button"
              onClick={() => handlePresetMultiplayer(2)}
              className="p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-right transition-colors cursor-pointer"
            >
              <div className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                <Users className="w-3.5 h-3.5" />
                <span>دونفره دونگی</span>
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">۲ نفره روی همین صفحه</div>
            </button>

            <button
              type="button"
              onClick={() => handlePresetMultiplayer(4)}
              className="p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-right transition-colors cursor-pointer"
            >
              <div className="text-xs font-bold text-blue-400 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>چهارنفره کامل</span>
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">تمام ۴ بازیکن دستی</div>
            </button>
          </div>
        </div>

        {/* Player Count Selector */}
        <div className="mt-5">
          <label className="block text-xs font-bold text-slate-300 mb-2">
            تعداد بازیکنان مسابقه:
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[2, 3, 4].map((count) => (
              <button
                key={`cnt-${count}`}
                type="button"
                onClick={() => handlePlayerCountChange(count)}
                className={`py-2.5 px-3 rounded-xl border text-center transition-all cursor-pointer font-bold text-xs ${
                  playerCount === count
                    ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-500/20'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                }`}
              >
                {toPersianDigits(count)} نفره
              </button>
            ))}
          </div>
        </div>

        {/* Players Draft Configuration List */}
        <div className="mt-5 space-y-3">
          <div className="text-xs font-bold text-slate-300">تنظیم مشخصات هر بازیکن:</div>

          {Array.from({ length: playerCount }).map((_, idx) => {
            const draft = drafts[idx];
            const cfg = COLOR_CONFIG[draft.color];

            return (
              <div
                key={`draft-${idx}`}
                className="p-3.5 rounded-2xl bg-slate-800/60 border border-slate-700/60 space-y-3"
              >
                <div className="flex items-center justify-between">
                  {/* Name Input & Color Badge */}
                  <div className="flex items-center gap-2 flex-1 ml-3">
                    <div
                      className="w-4 h-4 rounded-full border border-white/40 shrink-0"
                      style={{ backgroundColor: cfg.bgHex }}
                    />
                    <input
                      type="text"
                      value={draft.name}
                      onChange={(e) => handleUpdateDraft(idx, { name: e.target.value })}
                      placeholder={`نام بازیکن ${idx + 1}`}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  {/* Human vs AI toggle */}
                  <div className="flex items-center bg-slate-900 p-0.5 rounded-lg border border-slate-700 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleUpdateDraft(idx, { isAI: false })}
                      className={`px-2 py-1 text-[11px] font-bold rounded-md transition-colors cursor-pointer ${
                        !draft.isAI
                          ? 'bg-amber-500 text-slate-950'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      کاربر
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateDraft(idx, { isAI: true })}
                      className={`px-2 py-1 text-[11px] font-bold rounded-md transition-colors cursor-pointer ${
                        draft.isAI
                          ? 'bg-emerald-500 text-slate-950'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      کامپیوتر
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 text-xs text-slate-400">
                  {/* Color Selector */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px]">رنگ:</span>
                    <div className="flex items-center gap-1">
                      {colors.map((c) => {
                        const isSelected = draft.color === c;
                        const cCfg = COLOR_CONFIG[c];
                        return (
                          <button
                            key={`c-select-${idx}-${c}`}
                            type="button"
                            onClick={() => handleUpdateDraft(idx, { color: c })}
                            className={`w-5 h-5 rounded-full border transition-all cursor-pointer ${
                              isSelected
                                ? 'ring-2 ring-white scale-110 border-white'
                                : 'border-slate-600 opacity-60 hover:opacity-100'
                            }`}
                            style={{ backgroundColor: cCfg.bgHex }}
                            title={cCfg.nameFa}
                          />
                        );
                      })}
                    </div>
                  </div>

                  {/* AI Difficulty Selector if AI */}
                  {draft.isAI && (
                    <div className="flex items-center gap-1">
                      <span className="text-[11px]">سطح ربات:</span>
                      <select
                        value={draft.difficulty}
                        onChange={(e) =>
                          handleUpdateDraft(idx, {
                            difficulty: e.target.value as AIDifficulty,
                          })
                        }
                        className="bg-slate-900 border border-slate-700 text-amber-300 text-[11px] rounded px-1.5 py-0.5 focus:outline-none"
                      >
                        <option value="easy">آسان</option>
                        <option value="medium">متوسط</option>
                        <option value="hard">سخت (حرفه‌ای)</option>
                      </select>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Start Button */}
        <div className="mt-6">
          <button
            type="button"
            onClick={handleConfirmStart}
            className="w-full py-3.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-sm rounded-xl shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <Play className="w-5 h-5 fill-slate-950" />
            <span>شروع مسابقه منچ</span>
          </button>
        </div>
      </div>
    </div>
  );
};
