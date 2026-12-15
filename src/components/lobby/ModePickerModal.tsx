import React, { useState, useEffect } from 'react';
import {
  X,
  Globe,
  Swords,
  Users,
  Bot,
  Play,
  Coins,
  Check,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  ArrowLeft,
  Lock,
} from 'lucide-react';
import { AIDifficulty, BoardTheme, GameMode, PinStyle } from '../../types/game';
import { soundManager } from '../../utils/audio';
import { toPersianDigits } from '../../utils/boardLogic';

export type LobbyCategory = 'online' | 'team_up' | 'friends' | 'computer' | 'pass_n_play';

export type PassNPlayVariant = 'classic' | 'team_up' | 'quick';

interface ModePickerModalProps {
  category: LobbyCategory | null;
  coins: number;
  selectedPinStyle?: PinStyle;
  selectedBoardTheme?: BoardTheme;
  ownedPinStyles?: PinStyle[];
  ownedBoardThemes?: BoardTheme[];
  onUpdateAppearance?: (pinStyle: PinStyle, boardTheme: BoardTheme) => void;
  onOpenRules?: () => void;
  onOpenOnlineRooms?: (tab: 'create' | 'join') => void;
  onClose: () => void;
  onStartMatch: (
    mode: GameMode,
    options?: { entryFee?: number; aiDifficulty?: AIDifficulty; isQuick?: boolean }
  ) => void;
}

export const ModePickerModal: React.FC<ModePickerModalProps> = ({
  category,
  coins,
  selectedPinStyle = 'pin',
  selectedBoardTheme = 'classic',
  ownedPinStyles = ['pin'],
  ownedBoardThemes = ['classic'],
  onUpdateAppearance,
  onOpenRules,
  onOpenOnlineRooms,
  onClose,
  onStartMatch,
}) => {
  const [aiDifficulty, setAiDifficulty] = useState<AIDifficulty>('medium');
  const [feeError, setFeeError] = useState<string | null>(null);

  // Pass N Play 2-step state matching uploaded screenshot
  const [pnpStep, setPnpStep] = useState<'setup' | 'players'>('setup');
  const [pnpVariant, setPnpVariant] = useState<PassNPlayVariant>('classic');
  const [tokenStyle, setTokenStyle] = useState<PinStyle>(selectedPinStyle);
  const [themeStyle, setThemeStyle] = useState<BoardTheme>(selectedBoardTheme);

  useEffect(() => {
    setPnpStep('setup');
    setPnpVariant('classic');
    setTokenStyle(selectedPinStyle);
    setThemeStyle(selectedBoardTheme);
    setFeeError(null);
  }, [category, selectedPinStyle, selectedBoardTheme]);

  if (!category) return null;

  const titles: Record<LobbyCategory, { title: string; subtitle: string; icon: React.ReactNode }> = {
    online: {
      title: 'مسابقه آنلاین (ONLINE)',
      subtitle: 'انتخاب تعداد بازیکن و جایزه سکه',
      icon: <Globe className="w-5 h-5 text-emerald-400" />,
    },
    team_up: {
      title: 'بازی تیمی ضد هم (TEAM UP)',
      subtitle: 'هم‌تیمی‌ها مهره هم را نمی‌زنند',
      icon: <Swords className="w-5 h-5 text-rose-400" />,
    },
    friends: {
      title: 'بازی با دوستان (FRIENDS)',
      subtitle: 'انتخاب تعداد نفرات مسابقه',
      icon: <Users className="w-5 h-5 text-amber-400" />,
    },
    computer: {
      title: 'رقابت با ربات (COMPUTER)',
      subtitle: 'بازی با bot1، bot2 و bot3',
      icon: <Bot className="w-5 h-5 text-sky-400" />,
    },
    pass_n_play: {
      title: 'PASS N PLAY',
      subtitle: 'بازی چندنفره روی یک دستگاه',
      icon: <Users className="w-5 h-5 text-yellow-400" />,
    },
  };

  const info = titles[category];

  const handleOnlineLaunch = (mode: GameMode, fee: number) => {
    if (coins < fee) {
      setFeeError(`برای ورود به این میز حداقل ${toPersianDigits(fee)} سکه لازم است.`);
      return;
    }
    setFeeError(null);
    soundManager.playClick();
    onStartMatch(mode, { entryFee: fee, aiDifficulty: 'hard' });
  };

  // Faithful PASS N PLAY screen matching the uploaded screenshot:
  // SELECT THEME -> SELECT TOKEN -> SELECT GAME (Classic / Classic Team Up / QUICK) -> Next -> Player Count
  if (category === 'pass_n_play') {
    const themeOptions = (
      [
        { id: 'classic', label: 'کلاسیک', colorClass: 'from-sky-500 to-blue-700' },
        { id: 'royal', label: 'طلایی رویال', colorClass: 'from-amber-400 to-yellow-600' },
        { id: 'emerald', label: 'زمردی', colorClass: 'from-emerald-400 to-green-700' },
        { id: 'diamond_vip', label: 'الماس VIP', colorClass: 'from-cyan-400 to-sky-600' },
      ] as const
    ).filter((t) => t.id === 'classic' || ownedBoardThemes.includes(t.id));

    const handleCycleTheme = (dir: -1 | 1) => {
      if (themeOptions.length <= 1) return;
      soundManager.playClick();
      const idx = Math.max(0, themeOptions.findIndex((t) => t.id === themeStyle));
      const nextIdx = (idx + dir + themeOptions.length) % themeOptions.length;
      const nextTheme = themeOptions[nextIdx].id;
      setThemeStyle(nextTheme);
      onUpdateAppearance?.(tokenStyle, nextTheme);
    };

    const handleSelectToken = (pin: PinStyle) => {
      if (!ownedPinStyles.includes(pin)) return;
      soundManager.playClick();
      setTokenStyle(pin);
      onUpdateAppearance?.(pin, themeStyle);
    };

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80 backdrop-blur-sm animate-fadeIn">
        <div
          dir="ltr"
          className="w-full max-w-sm bg-gradient-to-b from-[#0b4bb3] via-[#083786] to-[#05235c] border-[3px] border-[#FFD200] rounded-3xl shadow-2xl text-white overflow-hidden relative"
        >
          {/* Close button */}
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="absolute top-3 right-3 z-20 p-1.5 rounded-full bg-black/40 text-slate-200 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          {pnpStep === 'setup' ? (
            <>
              {/* SELECT THEME Banner */}
              <div className="pt-4 pb-3 px-4 bg-[#072b6b]/70 border-b border-sky-400/30 flex flex-col items-center">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCycleTheme(-1)}
                    className="p-1 text-[#FFD200] hover:scale-110 cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <div
                    onClick={() => handleCycleTheme(1)}
                    className={`px-4 py-1.5 rounded-2xl bg-gradient-to-r ${
                      themeOptions.find((t) => t.id === themeStyle)?.colorClass
                    } border-2 border-[#FFD200] shadow-lg flex items-center gap-2 cursor-pointer`}
                  >
                    <Check className="w-4 h-4 text-slate-950 bg-[#FFD200] rounded-full p-0.5 stroke-[3]" />
                    <span className="text-xs font-black text-white drop-shadow">
                      SELECT THEME ({themeOptions.find((t) => t.id === themeStyle)?.label})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCycleTheme(1)}
                    className="p-1 text-[#FFD200] hover:scale-110 cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* SELECT TOKEN Section */}
              <div className="py-3 px-4 bg-gradient-to-b from-[#0b4bb3] to-[#08388a] border-b border-sky-400/30 text-center">
                <h3 className="text-sm font-black text-[#FFD200] tracking-wider drop-shadow mb-2.5">
                  SELECT TOKEN
                </h3>

                <div className="flex items-center justify-center gap-3">
                  <ChevronLeft className="w-5 h-5 text-[#FFD200] opacity-70" />

                  {/* Pin Token */}
                  <button
                    type="button"
                    onClick={() => handleSelectToken('pin')}
                    className={`relative w-12 h-12 rounded-2xl flex items-center justify-center border-2 transition-all cursor-pointer ${
                      tokenStyle === 'pin'
                        ? 'bg-white/15 border-[#FFD200] scale-110 shadow-lg'
                        : 'bg-black/25 border-white/15 opacity-75 hover:opacity-100'
                    }`}
                    title="پین کلاسیک"
                  >
                    <svg viewBox="0 0 24 24" className="w-7 h-7 text-sky-400" fill="currentColor">
                      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5S10.62 6.5 12 6.5s2.5 1.12 2.5 2.5S13.38 11.5 12 11.5z" stroke="#FFFFFF" strokeWidth="1.2" />
                    </svg>
                    {tokenStyle === 'pin' && (
                      <span className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-md bg-[#FFD200] text-slate-950 flex items-center justify-center shadow border border-amber-800">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </span>
                    )}
                  </button>

                  {/* 3D Pawn Token */}
                  <button
                    type="button"
                    onClick={() => handleSelectToken('pawn3d')}
                    className={`relative w-12 h-12 rounded-2xl flex items-center justify-center border-2 transition-all ${
                      !ownedPinStyles.includes('pawn3d')
                        ? 'bg-black/25 border-white/10 opacity-60 cursor-not-allowed'
                        : tokenStyle === 'pawn3d'
                        ? 'bg-white/15 border-[#FFD200] scale-110 shadow-lg cursor-pointer'
                        : 'bg-black/25 border-white/15 opacity-75 hover:opacity-100 cursor-pointer'
                    }`}
                    title="مهره سه بعدی (فروشگاه: ۶۰ الماس)"
                  >
                    <svg viewBox="0 0 24 24" className="w-7 h-7 text-sky-300" fill="currentColor">
                      <circle cx="12" cy="7" r="4" stroke="#FFFFFF" strokeWidth="1.2" />
                      <path d="M7 20h10l-2-9H9l-2 9z" stroke="#FFFFFF" strokeWidth="1.2" />
                    </svg>
                    {!ownedPinStyles.includes('pawn3d') ? (
                      <Lock className="w-3 h-3 text-[#FFD200] absolute top-1 left-1" />
                    ) : tokenStyle === 'pawn3d' ? (
                      <span className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-md bg-[#FFD200] text-slate-950 flex items-center justify-center shadow border border-amber-800">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </span>
                    ) : null}
                  </button>

                  {/* Crown VIP Token */}
                  <button
                    type="button"
                    onClick={() => handleSelectToken('crown_vip')}
                    className={`relative w-12 h-12 rounded-2xl flex items-center justify-center border-2 transition-all ${
                      !ownedPinStyles.includes('crown_vip')
                        ? 'bg-black/25 border-white/10 opacity-60 cursor-not-allowed'
                        : tokenStyle === 'crown_vip'
                        ? 'bg-sky-400/20 border-[#FFD200] scale-110 shadow-lg cursor-pointer'
                        : 'bg-black/25 border-white/15 opacity-75 hover:opacity-100 cursor-pointer'
                    }`}
                    title="مهره تاج الماس VIP (فروشگاه: ۳۲۰ الماس)"
                  >
                    <span className="text-lg">👑</span>
                    {!ownedPinStyles.includes('crown_vip') ? (
                      <Lock className="w-3 h-3 text-[#FFD200] absolute top-1 left-1" />
                    ) : tokenStyle === 'crown_vip' ? (
                      <span className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-md bg-[#FFD200] text-slate-950 flex items-center justify-center shadow border border-amber-800">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </span>
                    ) : null}
                  </button>

                  {/* Locked showcase token icon */}
                  <div className="relative w-11 h-11 rounded-2xl bg-black/25 border border-white/10 flex items-center justify-center opacity-60">
                    <span className="text-lg">🌀</span>
                    <Lock className="w-3 h-3 text-[#FFD200] absolute top-1 left-1" />
                  </div>

                  <ChevronRight className="w-5 h-5 text-[#FFD200] opacity-70" />
                </div>
              </div>

              {/* SELECT GAME Section */}
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-center relative">
                  <h3 className="text-base font-black text-[#FFD200] tracking-wider drop-shadow">
                    SELECT GAME
                  </h3>
                  {onOpenRules && (
                    <button
                      type="button"
                      onClick={() => {
                        soundManager.playClick();
                        onOpenRules();
                      }}
                      className="absolute right-0 w-7 h-7 rounded-full bg-slate-950/60 border-2 border-[#FFD200] text-[#FFD200] flex items-center justify-center cursor-pointer"
                    >
                      <HelpCircle className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* 3 Radio Game Cards: Classic | Classic Team Up | QUICK */}
                <div className="space-y-3 pt-1">
                  {(
                    [
                      {
                        id: 'classic',
                        title: 'Classic',
                        sub: '',
                        icon: '👥',
                      },
                      {
                        id: 'team_up',
                        title: 'Team Up',
                        sub: 'Classic',
                        icon: '⚔️',
                      },
                      {
                        id: 'quick',
                        title: 'QUICK',
                        sub: '',
                        icon: '⚡',
                      },
                    ] as const
                  ).map((item) => {
                    const active = pnpVariant === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          soundManager.playClick();
                          setPnpVariant(item.id);
                        }}
                        className="w-full flex items-center gap-3 group cursor-pointer"
                      >
                        {/* Left Gold-Bordered Mode Icon */}
                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-b from-[#175bc2] to-[#0a2f70] border-[2.5px] border-[#FFD200] shadow-lg flex items-center justify-center shrink-0">
                          <span className="text-2xl">{item.icon}</span>
                        </div>

                        {/* Right Radio Pill */}
                        <div
                          className={`flex-1 h-12 rounded-full border-[2.5px] flex items-center pl-1.5 pr-4 gap-3 transition-all ${
                            active
                              ? 'border-[#FFD200] bg-gradient-to-r from-[#1455b8] to-[#0c377d] shadow-[0_0_16px_rgba(255,210,0,0.45)]'
                              : 'border-[#FFD200]/70 bg-[#072963]/80 hover:border-[#FFD200]'
                          }`}
                        >
                          <div className="w-9 h-9 rounded-full border-[2.5px] border-[#FFD200] bg-[#041d4a] flex items-center justify-center shrink-0">
                            {active && (
                              <Check className="w-5 h-5 text-[#FFD200] stroke-[3.5]" />
                            )}
                          </div>
                          <div className="flex-1 text-center leading-tight">
                            {item.sub && (
                              <div className="text-[10px] font-bold text-sky-200">{item.sub}</div>
                            )}
                            <div className="text-base font-black text-white tracking-wide">
                              {item.title}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Next Button */}
                <div className="pt-2 flex items-center justify-center relative">
                  <button
                    type="button"
                    onClick={() => {
                      soundManager.playClick();
                      onClose();
                    }}
                    title="بازگشت"
                    className="absolute left-0 w-9 h-9 rounded-xl bg-slate-950/60 border-2 border-[#FFD200]/70 text-[#FFD200] flex items-center justify-center cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundManager.playClick();
                      setPnpStep('players');
                    }}
                    className="px-10 py-2 rounded-full bg-gradient-to-b from-[#1760cc] to-[#093275] border-[2.5px] border-[#FFD200] text-white font-black text-base shadow-[0_0_15px_rgba(255,210,0,0.35)] hover:brightness-110 active:scale-95 transition-all cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          ) : (
            /* Step 2: Choose Player Count for the chosen variant */
            <div dir="rtl" className="p-5 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-white/15">
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playClick();
                    setPnpStep('setup');
                  }}
                  className="p-1.5 rounded-xl bg-black/30 text-[#FFD200] cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4 rotate-180" />
                </button>
                <h3 className="text-sm font-black text-[#FFD200]">
                  {pnpVariant === 'team_up'
                    ? 'انتخاب حالت تیمی (Team Up)'
                    : pnpVariant === 'quick'
                    ? 'تعداد بازیکنان (حالت سریع QUICK)'
                    : 'انتخاب تعداد بازیکنان (Classic)'}
                </h3>
                <div className="w-6" />
              </div>

              {pnpVariant === 'team_up' ? (
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      soundManager.playClick();
                      onStartMatch('team_2v2');
                    }}
                    className="p-4 rounded-2xl bg-slate-950/50 hover:bg-slate-900 border-2 border-[#FFD200]/60 hover:border-[#FFD200] flex flex-col items-center gap-1 cursor-pointer"
                  >
                    <span className="text-lg font-black text-[#FFD200]">2VS2</span>
                    <span className="text-[11px] text-sky-200">۴ نفره تیمی</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundManager.playClick();
                      onStartMatch('team_3v3');
                    }}
                    className="p-4 rounded-2xl bg-slate-950/50 hover:bg-slate-900 border-2 border-[#FFD200]/60 hover:border-[#FFD200] flex flex-col items-center gap-1 cursor-pointer"
                  >
                    <span className="text-lg font-black text-[#FFD200]">3VS3</span>
                    <span className="text-[11px] text-sky-200">۶ نفره تیمی</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      soundManager.playClick();
                      onStartMatch('friends_2p', { isQuick: pnpVariant === 'quick' });
                    }}
                    className="py-4 px-2 rounded-2xl bg-slate-950/50 hover:bg-slate-900 border-2 border-[#FFD200]/60 hover:border-[#FFD200] flex flex-col items-center gap-1 cursor-pointer"
                  >
                    <span className="text-base font-black text-[#FFD200]">۲ نفره</span>
                    <span className="text-[10px] text-sky-200">قرمز و زرد</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundManager.playClick();
                      onStartMatch('friends_4p', { isQuick: pnpVariant === 'quick' });
                    }}
                    className="py-4 px-2 rounded-2xl bg-slate-950/50 hover:bg-slate-900 border-2 border-[#FFD200]/60 hover:border-[#FFD200] flex flex-col items-center gap-1 cursor-pointer"
                  >
                    <span className="text-base font-black text-[#FFD200]">۴ نفره</span>
                    <span className="text-[10px] text-sky-200">۴ رنگ کامل</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundManager.playClick();
                      onStartMatch('friends_6p', { isQuick: pnpVariant === 'quick' });
                    }}
                    className="py-4 px-2 rounded-2xl bg-slate-950/50 hover:bg-slate-900 border-2 border-[#FFD200]/60 hover:border-[#FFD200] flex flex-col items-center gap-1 cursor-pointer"
                  >
                    <span className="text-base font-black text-[#FFD200]">۶ نفره</span>
                    <span className="text-[10px] text-sky-200">۶ رنگ کامل</span>
                  </button>
                </div>
              )}

              {pnpVariant === 'quick' && (
                <p className="text-[11px] text-center text-emerald-300 font-bold">
                  در حالت QUICK، رساندن ۱ مهره به خانه مقصد برای پیروزی کافی است!
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Standard modals for ONLINE, TEAM UP, FRIENDS, COMPUTER
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-sm bg-gradient-to-b from-[#164a9c] to-[#0a275c] border-[3px] border-[#FFD200] rounded-3xl p-5 shadow-2xl text-white">
        <div className="flex items-center justify-between pb-3 border-b border-white/15">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-slate-950/50 border border-white/15">
              {info.icon}
            </div>
            <div>
              <h2 className="text-base font-black text-white">{info.title}</h2>
              <p className="text-[11px] text-sky-200">{info.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="p-1.5 rounded-full bg-slate-950/40 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 space-y-2.5">
          {category === 'online' && (
            <>
              {onOpenOnlineRooms && (
                <div className="p-3 rounded-2xl bg-gradient-to-b from-emerald-950/70 to-slate-950/70 border-2 border-[#FFD200] space-y-2.5 mb-1">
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
                      className="py-2.5 px-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow cursor-pointer active:scale-95 transition-transform"
                    >
                      ورود با کد دوست
                    </button>
                  </div>
                </div>
              )}

              <div className="text-[11px] font-bold text-sky-200/90 pt-1">
                یا رقابت سکه‌ای فوری با ربات:
              </div>

              <button
                type="button"
                onClick={() => handleOnlineLaunch('online_2p', 100)}
                className="w-full p-3.5 rounded-2xl bg-slate-950/50 hover:bg-slate-900/80 border-2 border-sky-400/50 hover:border-[#FFD200] flex items-center justify-between transition-all cursor-pointer"
              >
                <div className="text-right">
                  <div className="text-sm font-black text-white">۲ نفره (۱ مقابل bot1)</div>
                  <div className="text-[11px] text-emerald-300 font-bold">جایزه برد: ۲۰۰ سکه</div>
                </div>
                <div className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FFD200] text-slate-950 font-black text-xs">
                  <Coins className="w-3.5 h-3.5" />
                  <span>{toPersianDigits(100)}</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleOnlineLaunch('online_4p', 250)}
                className="w-full p-3.5 rounded-2xl bg-slate-950/50 hover:bg-slate-900/80 border-2 border-sky-400/50 hover:border-[#FFD200] flex items-center justify-between transition-all cursor-pointer"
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
                <div className="p-2.5 rounded-xl bg-rose-950/80 border border-rose-400/60 text-rose-200 text-xs text-center font-bold">
                  {feeError}
                </div>
              )}
            </>
          )}

          {category === 'team_up' && (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  onStartMatch('team_2v2');
                }}
                className="p-4 rounded-2xl bg-slate-950/50 hover:bg-slate-900/80 border-2 border-rose-400/50 hover:border-[#FFD200] flex flex-col items-center gap-1.5 transition-all cursor-pointer"
              >
                <span className="text-lg font-black text-[#FFD200]">2VS2</span>
                <span className="text-[11px] text-sky-100 font-bold">تیمی ۴ نفره</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  onStartMatch('team_3v3');
                }}
                className="p-4 rounded-2xl bg-slate-950/50 hover:bg-slate-900/80 border-2 border-rose-400/50 hover:border-[#FFD200] flex flex-col items-center gap-1.5 transition-all cursor-pointer"
              >
                <span className="text-lg font-black text-[#FFD200]">3VS3</span>
                <span className="text-[11px] text-sky-100 font-bold">تیمی ۶ نفره</span>
              </button>
            </div>
          )}

          {category === 'friends' && (
            <div className="space-y-3">
              {onOpenOnlineRooms && (
                <div className="p-3 rounded-2xl bg-gradient-to-b from-emerald-950/70 to-slate-950/70 border-2 border-[#FFD200] space-y-2.5">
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
                      className="py-2.5 px-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow cursor-pointer active:scale-95 transition-transform"
                    >
                      ورود با کد دوست
                    </button>
                  </div>
                </div>
              )}

              <div className="text-[11px] font-bold text-sky-200/90">
                یا بازی حضوری روی یک گوشی:
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playClick();
                    onStartMatch('friends_2p');
                  }}
                  className="py-3.5 px-2 rounded-2xl bg-slate-950/50 hover:bg-slate-900/80 border-2 border-sky-400/50 hover:border-[#FFD200] flex flex-col items-center gap-1 transition-all cursor-pointer"
                >
                  <span className="text-sm font-black text-[#FFD200]">۲ نفره</span>
                  <span className="text-[10px] text-sky-200">قرمز و زرد</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playClick();
                    onStartMatch('friends_4p');
                  }}
                  className="py-3.5 px-2 rounded-2xl bg-slate-950/50 hover:bg-slate-900/80 border-2 border-sky-400/50 hover:border-[#FFD200] flex flex-col items-center gap-1 transition-all cursor-pointer"
                >
                  <span className="text-sm font-black text-[#FFD200]">۴ نفره</span>
                  <span className="text-[10px] text-sky-200">۴ رنگ کامل</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playClick();
                    onStartMatch('friends_6p');
                  }}
                  className="py-3.5 px-2 rounded-2xl bg-slate-950/50 hover:bg-slate-900/80 border-2 border-sky-400/50 hover:border-[#FFD200] flex flex-col items-center gap-1 transition-all cursor-pointer"
                >
                  <span className="text-sm font-black text-[#FFD200]">۶ نفره</span>
                  <span className="text-[10px] text-sky-200">۶ رنگ کامل</span>
                </button>
              </div>
            </div>
          )}

          {category === 'computer' && (
            <>
              <div className="p-2.5 rounded-2xl bg-slate-950/45 border border-white/10">
                <div className="text-[11px] text-sky-200 font-bold mb-2">سطح هوش مصنوعی ربات‌ها:</div>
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
                          : 'bg-slate-900/70 text-slate-300 hover:text-white'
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
                    onStartMatch('vs_bot_2p', { aiDifficulty });
                  }}
                  className="py-3.5 px-3 rounded-2xl bg-slate-950/55 hover:bg-slate-900/80 border-2 border-emerald-400/50 hover:border-[#FFD200] flex flex-col items-center gap-1 cursor-pointer"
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
                    onStartMatch('vs_bot_4p', { aiDifficulty });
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
