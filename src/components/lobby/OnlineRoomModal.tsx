import React, { useState, useEffect } from 'react';
import {
  X,
  Wifi,
  WifiOff,
  Copy,
  Check,
  Share2,
  Play,
  Users,
  PlusCircle,
  LogIn,
  Crown,
} from 'lucide-react';
import type {
  OnlineGameType,
  OnlineRoomState,
  OnlineVariant,
} from '../../types/online';
import { COLOR_CONFIG, toPersianDigits } from '../../utils/boardLogic';
import { soundManager } from '../../utils/audio';

interface OnlineRoomModalProps {
  isOpen: boolean;
  initialTab?: 'create' | 'join';
  initialGameType?: OnlineGameType;
  initialJoinCode?: string;
  defaultPlayerName: string;
  clientId: string;
  wsStatus: 'connecting' | 'open' | 'closed';
  room: OnlineRoomState | null;
  error: string | null;
  onClearError: () => void;
  onCreateRoom: (opts: {
    playerName: string;
    gameType: OnlineGameType;
    variant: OnlineVariant;
    isQuick?: boolean;
  }) => void;
  onJoinRoom: (opts: { playerName: string; code: string }) => void;
  onStartRoom: (code: string, fillWithBots: boolean) => void;
  onLeaveRoom: () => void;
  onClose: () => void;
}

export const OnlineRoomModal: React.FC<OnlineRoomModalProps> = ({
  isOpen,
  initialTab = 'create',
  initialGameType = 'ludo',
  initialJoinCode = '',
  defaultPlayerName,
  clientId,
  wsStatus,
  room,
  error,
  onClearError,
  onCreateRoom,
  onJoinRoom,
  onStartRoom,
  onLeaveRoom,
  onClose,
}) => {
  const [tab, setTab] = useState<'create' | 'join'>(initialTab);
  const [playerName, setPlayerName] = useState(defaultPlayerName);
  const [gameType, setGameType] = useState<OnlineGameType>(initialGameType);
  const [variant, setVariant] = useState<OnlineVariant>('4p');
  const [isQuick, setIsQuick] = useState(false);
  const [joinCode, setJoinCode] = useState(initialJoinCode);
  const [fillWithBots, setFillWithBots] = useState(false);
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setTab(initialTab);
    setGameType(initialGameType);
    setVariant('4p');
    if (initialJoinCode) {
      setJoinCode(initialJoinCode);
      setTab('join');
    }
    setPlayerName(defaultPlayerName || 'بازیکن');
    setCopiedType(null);
  }, [isOpen, initialTab, initialGameType, initialJoinCode, defaultPlayerName]);

  if (!isOpen) return null;

  const isHost = room ? room.hostClientId === clientId : false;
  const joinedHumanCount = room ? room.seats.filter((s) => s.clientId !== null).length : 0;

  const copyText = (text: string, type: 'code' | 'link') => {
    soundManager.playClick();
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2000);
  };

  const handleShareInvite = async () => {
    if (!room) return;
    const shareUrl = `${window.location.origin}/?room=${room.code}`;
    const gameLabel = room.gameType === 'snakes' ? 'مار و پله' : 'منچ';
    const text = `بیا با هم آنلاین ${gameLabel} بازی کنیم! کد اتاق: ${room.code}\nلینک مستقیم ورود:\n${shareUrl}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'دعوت به بازی آنلاین',
          text,
          url: shareUrl,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    copyText(shareUrl, 'link');
  };

  const ludoVariants: { id: OnlineVariant; label: string }[] = [
    { id: '2p', label: '۲ نفره' },
    { id: '4p', label: '۴ نفره' },
    { id: '6p', label: '۶ نفره' },
    { id: 'team_2v2', label: 'تیمی 2VS2' },
  ];

  const snakesVariants: { id: OnlineVariant; label: string }[] = [
    { id: '2p', label: '۲ نفره' },
    { id: '3p', label: '۳ نفره' },
    { id: '4p', label: '۴ نفره' },
    { id: '6p', label: '۶ نفره' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-gradient-to-b from-[#164a9c] to-[#0a275c] border-[3px] border-[#FFD200] rounded-3xl p-5 shadow-2xl text-white">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/15">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-slate-950/50 border border-white/15 text-[#FFD200]">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black">بازی آنلاین با دوستان (کد اتاق)</h2>
              <div className="flex items-center gap-1.5 text-[11px] mt-0.5">
                {wsStatus === 'open' ? (
                  <span className="flex items-center gap-1 text-emerald-300 font-bold">
                    <Wifi className="w-3.5 h-3.5" />
                    متصل به سرور آنلاین
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-amber-300 font-bold">
                    <WifiOff className="w-3.5 h-3.5" />
                    در حال اتصال به سرور...
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              if (room && room.status === 'waiting') {
                onLeaveRoom();
              }
              onClose();
            }}
            className="p-1.5 rounded-full bg-slate-950/50 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-3 p-2.5 rounded-xl bg-rose-950/85 border border-rose-400/60 text-rose-200 text-xs font-bold text-center">
            {error}
          </div>
        )}

        {/* WAITING LOBBY VIEW */}
        {room && room.status === 'waiting' ? (
          <div className="mt-4 space-y-4">
            {/* Room Code Box */}
            <div className="p-4 rounded-2xl bg-slate-950/60 border-2 border-[#FFD200]/70 text-center space-y-2.5">
              <div className="text-xs font-bold text-sky-200">
                این کد یا لینک دعوت را برای دوستتان بفرستید تا با گوشی خودش وارد شود:
              </div>

              <div className="flex items-center justify-center gap-2">
                <span
                  dir="ltr"
                  className="text-3xl font-black tracking-[0.22em] text-[#FFD200] font-mono bg-slate-900/90 px-4 py-1.5 rounded-xl border border-white/15"
                >
                  {room.code}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => copyText(room.code, 'code')}
                  className="py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/15 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedType === 'code' ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span className="text-emerald-300">کد کپی شد</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-[#FFD200]" />
                      <span>کپی کد اتاق</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleShareInvite}
                  className="py-2 px-3 rounded-xl bg-sky-500/25 hover:bg-sky-500/40 border border-sky-400/50 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedType === 'link' ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span className="text-emerald-300">لینک کپی شد</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-4 h-4 text-sky-300" />
                      <span>ارسال لینک دعوت</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Room Seats List */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-sky-200 px-1">
                <span>
                  بازیکنان حاضر ({toPersianDigits(joinedHumanCount)} / {toPersianDigits(room.maxPlayers)})
                </span>
                <span className="text-[#FFD200]">
                  {room.gameType === 'snakes' ? 'مار و پله' : 'منچ'} • {room.variant}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {room.seats.map((seat) => {
                  const cfg = COLOR_CONFIG[seat.color];
                  const occupied = seat.clientId !== null;
                  const isMe = seat.clientId === clientId;
                  const isSeatHost = seat.clientId === room.hostClientId;
                  return (
                    <div
                      key={`seat-${seat.seatIndex}`}
                      className={`p-2.5 rounded-xl border flex items-center justify-between gap-1.5 ${
                        occupied
                          ? 'bg-slate-950/65 border-emerald-400/50'
                          : 'bg-slate-950/30 border-white/10 opacity-60'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/80 shrink-0"
                          style={{ backgroundColor: cfg.bgHex }}
                        />
                        <div className="truncate">
                          <div className="text-xs font-black text-white truncate flex items-center gap-1">
                            {isSeatHost && <Crown className="w-3 h-3 text-[#FFD200] shrink-0" />}
                            <span className="truncate">{seat.name}</span>
                          </div>
                          <div className="text-[10px] text-sky-200/80">
                            {isMe ? 'شما' : occupied ? 'آماده بازی' : 'صندلی خالی'}
                          </div>
                        </div>
                      </div>
                      {occupied && (
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            seat.connected ? 'bg-emerald-400' : 'bg-rose-400'
                          }`}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Host vs Guest Controls */}
            {isHost ? (
              <div className="space-y-2.5 pt-1">
                {joinedHumanCount < room.maxPlayers && (
                  <label className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950/45 border border-white/15 text-xs cursor-pointer">
                    <span className="font-bold text-sky-100">پر کردن صندلی‌های خالی با ربات</span>
                    <input
                      type="checkbox"
                      checked={fillWithBots}
                      onChange={(e) => setFillWithBots(e.target.checked)}
                      className="w-4 h-4 accent-[#FFD200]"
                    />
                  </label>
                )}

                <button
                  type="button"
                  disabled={!fillWithBots && joinedHumanCount < 2}
                  onClick={() => {
                    soundManager.playClick();
                    onStartRoom(room.code, fillWithBots);
                  }}
                  className="w-full py-3 rounded-2xl bg-gradient-to-r from-[#FFD200] to-amber-500 text-slate-950 font-black text-sm shadow-lg flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-slate-950" />
                  <span>شروع بازی آنلاین</span>
                </button>
              </div>
            ) : (
              <div className="p-3 rounded-2xl bg-slate-950/55 border border-sky-400/35 text-center text-xs font-bold text-sky-200">
                شما وارد اتاق شدید! منتظر بمانید تا میزبان دکمه شروع را بزند...
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onLeaveRoom();
              }}
              className="w-full py-2.5 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border border-rose-400/40 text-rose-200 text-xs font-bold cursor-pointer"
            >
              خروج از اتاق
            </button>
          </div>
        ) : (
          /* CREATE OR JOIN FORM */
          <div className="mt-4 space-y-4">
            {/* Switch Tabs */}
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-950/45 rounded-2xl">
              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  onClearError();
                  setTab('create');
                }}
                className={`py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  tab === 'create'
                    ? 'bg-[#FFD200] text-slate-950'
                    : 'text-sky-200 hover:text-white'
                }`}
              >
                <PlusCircle className="w-4 h-4" />
                <span>ساخت اتاق جدید</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  onClearError();
                  setTab('join');
                }}
                className={`py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  tab === 'join'
                    ? 'bg-[#FFD200] text-slate-950'
                    : 'text-sky-200 hover:text-white'
                }`}
              >
                <LogIn className="w-4 h-4" />
                <span>ورود با کد دوست</span>
              </button>
            </div>

            {/* Player Name Input */}
            <div>
              <label className="block text-xs font-bold text-sky-200 mb-1">نام شما در بازی:</label>
              <input
                type="text"
                value={playerName}
                maxLength={18}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="نام خود را وارد کنید..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/65 border border-white/20 text-sm font-bold text-white focus:outline-none focus:border-[#FFD200]"
              />
            </div>

            {tab === 'create' ? (
              <>
                {/* Game Selector */}
                <div>
                  <label className="block text-xs font-bold text-sky-200 mb-1.5">انتخاب بازی:</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        soundManager.playClick();
                        setGameType('ludo');
                        setVariant('4p');
                      }}
                      className={`py-2.5 rounded-xl border-2 text-xs font-black cursor-pointer ${
                        gameType === 'ludo'
                          ? 'bg-sky-500/25 border-[#FFD200] text-[#FFD200]'
                          : 'bg-slate-950/45 border-white/15 text-slate-200'
                      }`}
                    >
                      🎲 منچ (LUDO)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundManager.playClick();
                        setGameType('snakes');
                        setVariant('4p');
                      }}
                      className={`py-2.5 rounded-xl border-2 text-xs font-black cursor-pointer ${
                        gameType === 'snakes'
                          ? 'bg-emerald-500/25 border-[#FFD200] text-[#FFD200]'
                          : 'bg-slate-950/45 border-white/15 text-slate-200'
                      }`}
                    >
                      🐍 مار و پله
                    </button>
                  </div>
                </div>

                {/* Variant / Player Count */}
                <div>
                  <label className="block text-xs font-bold text-sky-200 mb-1.5">ظرفیت اتاق:</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(gameType === 'ludo' ? ludoVariants : snakesVariants).map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          soundManager.playClick();
                          setVariant(v.id);
                        }}
                        className={`py-2.5 rounded-xl border-2 text-xs font-black cursor-pointer ${
                          variant === v.id
                            ? 'bg-[#FFD200] border-[#FFD200] text-slate-950'
                            : 'bg-slate-950/45 border-white/15 text-white'
                        }`}
                      >
                        {v.label}
                      </button>
                    ))}
                  </div>
                </div>

                {gameType === 'ludo' && variant !== 'team_2v2' && (
                  <label className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950/45 border border-white/15 text-xs cursor-pointer">
                    <span className="font-bold text-sky-100">حالت سریع (برد با رساندن ۱ مهره)</span>
                    <input
                      type="checkbox"
                      checked={isQuick}
                      onChange={(e) => setIsQuick(e.target.checked)}
                      className="w-4 h-4 accent-[#FFD200]"
                    />
                  </label>
                )}

                <button
                  type="button"
                  onClick={() => {
                    soundManager.playClick();
                    onCreateRoom({
                      playerName: playerName.trim() || 'میزبان',
                      gameType,
                      variant,
                      isQuick: gameType === 'ludo' ? isQuick : false,
                    });
                  }}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#FFD200] to-amber-500 text-slate-950 font-black text-sm shadow-lg active:scale-95 transition-transform cursor-pointer"
                >
                  ساخت اتاق و دریافت کد ۶ رقمی
                </button>
              </>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-bold text-sky-200 mb-1">کد ۶ رقمی اتاق دوست:</label>
                  <input
                    dir="ltr"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="123456"
                    className="w-full px-4 py-3 rounded-xl bg-slate-950/75 border-2 border-[#FFD200]/50 text-center text-2xl font-black tracking-[0.25em] text-[#FFD200] font-mono focus:outline-none focus:border-[#FFD200]"
                  />
                </div>

                <button
                  type="button"
                  disabled={joinCode.trim().length < 4}
                  onClick={() => {
                    soundManager.playClick();
                    onJoinRoom({
                      playerName: playerName.trim() || 'بازیکن',
                      code: joinCode.trim(),
                    });
                  }}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-400 to-emerald-500 text-slate-950 font-black text-sm shadow-lg disabled:opacity-45 active:scale-95 transition-transform cursor-pointer"
                >
                  ورود به اتاق دوست
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
