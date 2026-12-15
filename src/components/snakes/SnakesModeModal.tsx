import React, { useState } from 'react';
import { X, Globe, Users, Bot, Play, Coins } from 'lucide-react';
import { AIDifficulty } from '../../types/game';
import { soundManager } from '../../utils/audio';
import { toPersianDigits } from '../../utils/boardLogic';

export type SnakesCategory = 'online' | 'friends' | 'computer' | 'pass_n_play';

export interface SnakesMatchConfig {
  mode: 'online_2p' | 'online_4p' | 'friends_2p' | 'friends_3p' | 'friends_4p' | 'friends_6p' | 'vs_bot_2p' | 'vs_bot_4p';
  playerCount: number;
  withBots: boolean;
  aiDifficulty: AIDifficulty;
  entryFee: number;
  rewardCoins: number;
}

interface SnakesModeModalProps {
  category: SnakesCategory | null;
  coins: number;
  onOpenOnlineRooms?: (tab: 'create' | 'join') => void;
  onClose: () => void;
  onStartMatch: (config: SnakesMatchConfig) => void;
}

export const SnakesModeModal: React.FC<SnakesModeModalProps> = ({
  category,
  coins,
  onOpenOnlineRooms,
  onClose,
  onStartMatch,
}) => {
  const [aiDifficulty, setAiDifficulty] = useState<AIDifficulty>('medium');
  const [feeError, setFeeError] = useState<string | null>(null);

  if (!category) return null;

  const titles: Record<SnakesCategory, { title: string; subtitle: string; icon: React.ReactNode }> = {
    online: {
      title: 'مار و پله آنلاین (PLAY ONLINE)',
      subtitle: 'انتخاب میز و جایزه سکه',
      icon: <Globe className="w-5 h-5 text-emerald-300" />,
    },
    friends: {
      title: 'بازی با دوستان (FRIENDS)',
      subtitle: 'انتخاب تعداد بازیکنان مار و پله',
      icon: <Users className="w-5 h-5 text-[#FFD200]" />,
    },
    computer: {
      title: 'مار و پله با ربات (COMPUTER)',
      subtitle: 'رقابت با bot1، bot2 و bot3',
      icon: <Bot className="w-5 h-5 text-sky-300" />,
    },
    pass_n_play: {
      title: 'دورهمی (PASS N PLAY)',
      subtitle: 'بازی نوبتی با دوستان روی یک دستگاه',
      icon: <Users className="w-5 h-5 text-[#FFD200]" />,
    },
  };

  const info = titles[category];

  const handleOnline = (playerCount: 2 | 4, entryFee: number, rewardCoins: number) => {
    if (coins < entryFee) {
      setFeeError(`برای ورود به این میز حداقل ${toPersianDigits(entryFee)} سکه لازم است.`);
      return;
    }
    setFeeError(null);
    soundManager.playClick();
    onStartMatch({
      mode: playerCount === 2 ? 'online_2p' : 'online_4p',
      playerCount,
      withBots: true,
      aiDifficulty: 'medium',
      entryFee,
      rewardCoins,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-sm bg-gradient-to-b from-[#0f5c61] to-[#083336] border-[3px] border-[#FFD200] rounded-3xl p-5 shadow-2xl text-white">
        <div className="flex items-center justify-between pb-3 border-b border-white/15">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-black/30 border border-white/15">
              {info.icon}
            </div>
            <div>
              <h2 className="text-base font-black text-white">{info.title}</h2>
              <p className="text-[11px] text-emerald-200">{info.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="p-1.5 rounded-full bg-black/35 text-slate-200 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 space-y-2.5">
          {category === 'online' && (
            <>
              {onOpenOnlineRooms && (
                <div className="p-3 rounded-2xl bg-black/40 border-2 border-[#FFD200] space-y-2.5 mb-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-[#FFD200]">
                      بازی آنلاین با دوستان (گوشی جدا)
                    </span>
                    <span className="text-[10px] font-bold text-emerald-300">کد ۶ رقمی واقعی</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        soundManager.playClick();
                        onClose();
                        onOpenOnlineRooms('create');
                      }}
                      className="py-2.5 px-2 rounded-xl bg-gradient-to-r from-[#FFD200] to-amber-500 text-slate-950 font-black text-xs shadow cursor-pointer active:scale-95 transition-transform"
                    >
                      ساخت اتاق و دریافت کد
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundManager.playClick();
                        onClose();
                        onOpenOnlineRooms('join');
                      }}
                      className="py-2.5 px-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black text-xs shadow cursor-pointer active:scale-95 transition-transform"
                    >
                      ورود با کد دوست
                    </button>
                  </div>
                </div>
              )}

              <div className="text-[11px] font-bold text-emerald-200/90 pt-1">
                یا رقابت سکه‌ای فوری با ربات:
              </div>

              <button
                type="button"
                onClick={() => handleOnline(2, 100, 200)}
                className="w-full p-3.5 rounded-2xl bg-black/30 hover:bg-black/45 border-2 border-emerald-400/50 hover:border-[#FFD200] flex items-center justify-between transition-all cursor-pointer"
              >
                <div className="text-right">
                  <div className="text-sm font-black text-white">۲ نفره (شما مقابل bot1)</div>
                  <div className="text-[11px] text-emerald-300 font-bold">جایزه برد: ۲۰۰ سکه</div>
                </div>
                <div className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FFD200] text-slate-950 font-black text-xs">
                  <Coins className="w-3.5 h-3.5" />
                  <span>{toPersianDigits(100)}</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleOnline(4, 250, 1000)}
                className="w-full p-3.5 rounded-2xl bg-black/30 hover:bg-black/45 border-2 border-emerald-400/50 hover:border-[#FFD200] flex items-center justify-between transition-all cursor-pointer"
              >
                <div className="text-right">
                  <div className="text-sm font-black text-white">۴ نفره (رقابت کامل)</div>
                  <div className="text-[11px] text-emerald-300 font-bold">جایزه برد: ۱,۰۰۰ سکه</div>
                </div>
                <div className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FFD200] text-slate-950 font-black text-xs">
                  <Coins className="w-3.5 h-3.5" />
                  <span>{toPersianDigits(250)}</span>
                </div>
              </button>

              {feeError && (
                <div className="p-2.5 rounded-xl bg-rose-950/85 border border-rose-400/60 text-rose-200 text-xs text-center font-bold">
                  {feeError}
                </div>
              )}
            </>
          )}

          {(category === 'friends' || category === 'pass_n_play') && (
            <div className="space-y-2.5">
              {category === 'friends' && onOpenOnlineRooms && (
                <div className="p-3 rounded-2xl bg-black/40 border-2 border-[#FFD200] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-[#FFD200]">
                      آنلاین از راه دور (گوشی جدا)
                    </span>
                    <span className="text-[10px] font-bold text-emerald-300">با کد و لینک</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        soundManager.playClick();
                        onClose();
                        onOpenOnlineRooms('create');
                      }}
                      className="py-2.5 px-2 rounded-xl bg-gradient-to-r from-[#FFD200] to-amber-500 text-slate-950 font-black text-xs shadow cursor-pointer active:scale-95 transition-transform"
                    >
                      ساخت اتاق و کد
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundManager.playClick();
                        onClose();
                        onOpenOnlineRooms('join');
                      }}
                      className="py-2.5 px-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black text-xs shadow cursor-pointer active:scale-95 transition-transform"
                    >
                      ورود با کد دوست
                    </button>
                  </div>
                </div>
              )}

              {category === 'friends' && (
                <div className="text-[11px] font-bold text-emerald-200/90">
                  یا بازی حضوری روی یک گوشی:
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                {([2, 3, 4, 6] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => {
                      soundManager.playClick();
                      onStartMatch({
                        mode:
                          cnt === 2
                            ? 'friends_2p'
                            : cnt === 3
                            ? 'friends_3p'
                            : cnt === 4
                            ? 'friends_4p'
                            : 'friends_6p',
                        playerCount: cnt,
                        withBots: false,
                        aiDifficulty: 'medium',
                        entryFee: 0,
                        rewardCoins: 0,
                      });
                    }}
                    className="py-3.5 px-3 rounded-2xl bg-black/30 hover:bg-black/45 border-2 border-emerald-400/40 hover:border-[#FFD200] flex flex-col items-center gap-1 transition-all cursor-pointer"
                  >
                    <span className="text-base font-black text-[#FFD200]">
                      {toPersianDigits(cnt)} نفره
                    </span>
                    <span className="text-[10px] text-emerald-100">
                      {toPersianDigits(cnt)} مهره رنگی
                    </span>
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-center text-emerald-200/80">
                بازی دوستانه بدون جایزه سکه است؛ جایزه فقط در رقابت با ربات تعلق می‌گیرد.
              </p>
            </div>
          )}

          {category === 'computer' && (
            <>
              <div className="p-2.5 rounded-2xl bg-black/30 border border-white/15">
                <div className="text-[11px] text-emerald-200 font-bold mb-2">سطح ربات‌ها:</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'easy', label: 'آسان' },
                      { id: 'medium', label: 'متوسط' },
                      { id: 'hard', label: 'سخت' },
                    ] as const
                  ).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        soundManager.playClick();
                        setAiDifficulty(d.id);
                      }}
                      className={`py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        aiDifficulty === d.id
                          ? 'bg-[#FFD200] text-slate-950 shadow'
                          : 'bg-black/40 text-slate-200 hover:text-white'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playClick();
                    onStartMatch({
                      mode: 'vs_bot_2p',
                      playerCount: 2,
                      withBots: true,
                      aiDifficulty,
                      entryFee: 0,
                      rewardCoins: 150,
                    });
                  }}
                  className="py-3.5 px-3 rounded-2xl bg-black/30 hover:bg-black/45 border-2 border-emerald-400/50 hover:border-[#FFD200] flex flex-col items-center gap-1 cursor-pointer"
                >
                  <span className="text-sm font-black text-white flex items-center gap-1">
                    <Play className="w-3.5 h-3.5 fill-emerald-400 text-emerald-400" />
                    ۲ نفره با ربات
                  </span>
                  <span className="text-[10px] text-emerald-300 font-mono">شما + bot1</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundManager.playClick();
                    onStartMatch({
                      mode: 'vs_bot_4p',
                      playerCount: 4,
                      withBots: true,
                      aiDifficulty,
                      entryFee: 0,
                      rewardCoins: 250,
                    });
                  }}
                  className="py-3.5 px-3 rounded-2xl bg-gradient-to-r from-[#FFD200] to-amber-500 text-slate-950 flex flex-col items-center gap-1 shadow-lg cursor-pointer"
                >
                  <span className="text-sm font-black flex items-center gap-1">
                    <Play className="w-3.5 h-3.5 fill-slate-950" />
                    ۴ نفره با ربات
                  </span>
                  <span className="text-[10px] font-extrabold font-mono">bot1, bot2, bot3</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
