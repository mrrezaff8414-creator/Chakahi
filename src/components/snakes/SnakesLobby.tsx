import React, { useState } from 'react';
import {
  Plus,
  ShoppingCart,
  Home,
  Users,
  MessageCircle,
  Dices,
  Settings,
  Music,
} from 'lucide-react';
import { PlayerProfile } from '../../types/game';
import { soundManager } from '../../utils/audio';
import { SPIN_COOLDOWN_MS } from '../../utils/playerProfile';
import { SnakesCategory, SnakesMatchConfig, SnakesModeModal } from './SnakesModeModal';
import { SpinWheelModal } from '../lobby/SpinWheelModal';
import { ShopInventoryModal } from '../lobby/ShopInventoryModal';
import { ExtraLobbyModalKind, TournamentAddaModal } from '../lobby/TournamentAddaModal';

interface SnakesLobbyProps {
  profile: PlayerProfile;
  musicEnabled: boolean;
  onToggleMusic: () => void;
  onUpdateProfile: (next: PlayerProfile) => void;
  onStartSnakesMatch: (config: SnakesMatchConfig) => void;
  onSwitchToLudo: () => void;
  onOpenOnlineRooms: (tab: 'create' | 'join', gameType?: 'ludo' | 'snakes') => void;
  onOpenSettings: () => void;
  onOpenStats: () => void;
}

export const SnakesLobby: React.FC<SnakesLobbyProps> = ({
  profile,
  musicEnabled,
  onToggleMusic,
  onUpdateProfile,
  onStartSnakesMatch,
  onSwitchToLudo,
  onOpenOnlineRooms,
  onOpenSettings,
  onOpenStats,
}) => {
  const [category, setCategory] = useState<SnakesCategory | null>(null);
  const [isSpinOpen, setIsSpinOpen] = useState(false);
  const [shopTab, setShopTab] = useState<'shop' | 'inventory' | null>(null);
  const [extraModal, setExtraModal] = useState<ExtraLobbyModalKind>(null);
  const [activeTab, setActiveTab] = useState<'home' | 'friends' | 'social' | 'inventory' | 'store'>('home');
  const canSpinToday = Date.now() - (profile.lastSpinAt || 0) >= SPIN_COOLDOWN_MS;

  return (
    <div className="min-h-screen w-full snakes-screen-bg flex flex-col items-center justify-between relative overflow-hidden select-none">
      {/* Subtle Angled Snakes & Ladders Board Watermark Pattern matching screenshot */}
      <div
        className="absolute inset-0 opacity-[0.12] pointer-events-none"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='160' height='160' viewBox='0 0 160 160' xmlns='http://www.w3.org/2000/svg'%3E%3Cg transform='rotate(-22 80 80)' fill='none' stroke='%23000000' stroke-width='1.5'%3E%3Crect x='10' y='10' width='35' height='35'/%3E%3Crect x='45' y='10' width='35' height='35'/%3E%3Crect x='80' y='10' width='35' height='35'/%3E%3Crect x='10' y='45' width='35' height='35'/%3E%3Crect x='45' y='45' width='35' height='35'/%3E%3Crect x='80' y='45' width='35' height='35'/%3E%3Cline x1='22' y1='15' x2='62' y2='75' stroke-width='2.5'/%3E%3Cline x1='30' y1='15' x2='70' y2='75' stroke-width='2.5'/%3E%3Cpath d='M95 18 Q110 40 90 60 T105 90' stroke-width='3'/%3E%3C/g%3E%3C/svg%3E")`,
          backgroundSize: '180px 180px',
        }}
      />

      {/* TOP BAR (Teal with Gold trim matching screenshot) */}
      <header
        dir="ltr"
        className="relative z-30 w-full max-w-[480px] bg-gradient-to-b from-[#0f5c61] to-[#08383b] border-b-[3px] border-[#FFD200] px-2.5 py-1.5 shadow-xl flex items-center justify-between gap-2"
      >
        {/* Left: Avatar + Level Star + Name */}
        <button
          type="button"
          onClick={() => {
            soundManager.playClick();
            setExtraModal('profile');
          }}
          className="flex flex-col items-center shrink-0 cursor-pointer"
        >
          <div className="relative">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-gradient-to-b from-slate-200 to-slate-400 border-2 border-[#FFD200] shadow-md flex items-center justify-center overflow-hidden">
              <svg viewBox="0 0 24 24" className="w-8 h-8 text-slate-500 mt-1" fill="currentColor">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21c0-4 3.5-6.5 8-6.5s8 2.5 8 6.5" />
              </svg>
            </div>
            {/* Level Star */}
            <div className="absolute -top-1.5 -left-1.5 w-5 h-5 flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-5 h-5 text-[#FFD200] drop-shadow" fill="currentColor">
                <polygon points="12 2 15.1 8.3 22 9.3 17 14.1 18.2 21 12 17.8 5.8 21 7 14.1 2 9.3 8.9 8.3" stroke="#92400E" strokeWidth="1.5" />
              </svg>
              <span className="absolute text-[9px] font-black text-slate-950 leading-none pt-0.5 tabular-nums">
                {profile.level}
              </span>
            </div>
          </div>
          <span className="text-[9px] font-bold text-white max-w-[54px] truncate mt-0.5">
            {profile.playerName}
          </span>
        </button>

        {/* Center: Coins + (+) + Diamonds */}
        <div className="flex-1 flex items-center justify-center">
          <div className="w-full max-w-[260px] flex items-center justify-between bg-black/50 border border-[#FFD200]/50 rounded-full px-2 py-1 shadow-inner">
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                setShopTab('shop');
              }}
              className="flex items-center gap-1.5 cursor-pointer"
            >
              <span className="w-5 h-5 rounded-full bg-gradient-to-b from-yellow-300 to-amber-500 border border-amber-800 shrink-0" />
              <span className="text-xs sm:text-sm font-black text-white tabular-nums">
                {profile.coins.toLocaleString('en-US')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                setShopTab('shop');
              }}
              aria-label="فروشگاه"
              className="w-6 h-6 rounded-full bg-gradient-to-b from-sky-400 to-emerald-500 border border-[#FFD200] text-slate-950 flex items-center justify-center shadow cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
            </button>

            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                setShopTab('shop');
              }}
              className="flex items-center gap-1.5 cursor-pointer"
            >
              <span className="text-xs sm:text-sm font-black text-white tabular-nums">
                {profile.diamonds.toLocaleString('en-US')}
              </span>
              <svg viewBox="0 0 24 24" className="w-5 h-5 text-sky-400 shrink-0" fill="currentColor">
                <polygon points="12,2 22,9 12,22 2,9" stroke="#BAE6FD" strokeWidth="1.2" />
              </svg>
            </button>
          </div>
        </div>

        {/* Right: Music & Cart Buttons */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              onToggleMusic();
              soundManager.playClick();
            }}
            aria-label="موسیقی"
            title={musicEnabled ? 'قطع موسیقی' : 'پخش موسیقی'}
            className={`w-9 h-9 rounded-full bg-gradient-to-b from-[#13747a] to-[#08383b] border-2 flex items-center justify-center shadow-lg active:scale-95 transition-transform cursor-pointer ${
              musicEnabled ? 'border-emerald-400 text-emerald-300' : 'border-white/25 text-slate-400'
            }`}
          >
            <Music className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setShopTab('shop');
            }}
            aria-label="فروشگاه"
            className="w-10 h-10 rounded-full bg-gradient-to-b from-[#13747a] to-[#08383b] border-2 border-[#FFD200] text-[#FFD200] flex items-center justify-center shadow-lg active:scale-95 transition-transform cursor-pointer"
          >
            <ShoppingCart className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main
        dir="ltr"
        className="relative z-20 w-full max-w-[480px] flex-1 flex flex-col items-center justify-between px-4 py-2"
      >
        {/* Left Floating K Crown */}
        <button
          type="button"
          onClick={() => {
            soundManager.playClick();
            setExtraModal('king_club');
          }}
          className="absolute left-3 top-2 w-11 h-11 rounded-full bg-gradient-to-b from-[#FFD200] via-amber-500 to-amber-700 border-2 border-yellow-200 shadow-lg flex flex-col items-center justify-center active:scale-95 transition-transform cursor-pointer z-30"
          title="باشگاه پادشاهان"
        >
          <span className="text-[8px] leading-none">👑</span>
          <span className="text-sm font-black text-slate-950 leading-none font-serif">K</span>
        </button>

        {/* Right Floating Themes Mini-Preview */}
        <button
          type="button"
          onClick={() => {
            soundManager.playClick();
            setShopTab('inventory');
          }}
          className="absolute right-3 top-2 w-10 h-14 rounded-lg bg-slate-900 border-2 border-sky-400 shadow-lg overflow-hidden flex flex-col items-center justify-center p-0.5 active:scale-95 transition-transform cursor-pointer z-30"
          title="شخصی‌سازی و انبار"
        >
          <div className="w-full h-full rounded bg-gradient-to-br from-emerald-300 via-yellow-200 to-rose-300 grid grid-cols-2 grid-rows-2 gap-0.5 p-0.5">
            <div className="bg-red-500 rounded-xs" />
            <div className="bg-green-500 rounded-xs" />
            <div className="bg-blue-500 rounded-xs" />
            <div className="bg-yellow-400 rounded-xs" />
          </div>
        </button>

        {/* CENTER SNAKES AND LADDERS HERO EMBLEM */}
        <div className="w-full flex flex-col items-center pt-1">
          {/* GO GREEN BREATHE CLEAN eco badge */}
          <div className="px-3 py-0.5 rounded-full bg-emerald-950/60 border border-emerald-400/50 text-center shadow mb-1">
            <span className="text-[9px] font-black text-emerald-300 tracking-wide">
              🌴 GO GREEN · BREATHE CLEAN 🌴
            </span>
          </div>

          <div className="w-64 sm:w-72">
            <svg viewBox="0 0 320 155" className="w-full h-auto drop-shadow-[0_10px_18px_rgba(0,0,0,0.55)]">
              {/* Two Crossed White Ladders */}
              <g stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round">
                {/* Ladder 1 (\) */}
                <line x1="78" y1="15" x2="218" y2="145" />
                <line x1="98" y1="5" x2="238" y2="135" />
                <line x1="88" y1="22" x2="108" y2="12" />
                <line x1="108" y1="40" x2="128" y2="30" />
                <line x1="188" y1="115" x2="208" y2="105" />
                <line x1="208" y1="133" x2="228" y2="123" />

                {/* Ladder 2 (/) */}
                <line x1="242" y1="15" x2="102" y2="145" />
                <line x1="222" y1="5" x2="82" y2="135" />
                <line x1="232" y1="22" x2="212" y2="12" />
                <line x1="212" y1="40" x2="192" y2="30" />
                <line x1="132" y1="115" x2="112" y2="105" />
                <line x1="112" y1="133" x2="92" y2="123" />
              </g>

              {/* Left Cartoon Green Snake */}
              <g transform="translate(56, 30)">
                <path
                  d="M20,90 C-5,80 -5,45 12,35 C22,28 18,12 6,16"
                  fill="none"
                  stroke="#16A34A"
                  strokeWidth="18"
                  strokeLinecap="round"
                />
                <circle cx="8" cy="18" r="16" fill="#22C55E" stroke="#14532D" strokeWidth="2.5" />
                <circle cx="3" cy="14" r="4" fill="#FFFFFF" />
                <circle cx="13" cy="14" r="4" fill="#FFFFFF" />
                <circle cx="3" cy="14" r="2" fill="#0F172A" />
                <circle cx="13" cy="14" r="2" fill="#0F172A" />
                <path d="M-4,26 Q-14,32 -20,28" fill="none" stroke="#EC4899" strokeWidth="2.5" strokeLinecap="round" />
              </g>

              {/* Right Cartoon Green Snake */}
              <g transform="translate(264, 30) scale(-1, 1)">
                <path
                  d="M20,90 C-5,80 -5,45 12,35 C22,28 18,12 6,16"
                  fill="none"
                  stroke="#16A34A"
                  strokeWidth="18"
                  strokeLinecap="round"
                />
                <circle cx="8" cy="18" r="16" fill="#22C55E" stroke="#14532D" strokeWidth="2.5" />
                <circle cx="3" cy="14" r="4" fill="#FFFFFF" />
                <circle cx="13" cy="14" r="4" fill="#FFFFFF" />
                <circle cx="3" cy="14" r="2" fill="#0F172A" />
                <circle cx="13" cy="14" r="2" fill="#0F172A" />
                <path d="M-4,26 Q-14,32 -20,28" fill="none" stroke="#EC4899" strokeWidth="2.5" strokeLinecap="round" />
              </g>

              {/* Teal & Gold Shield Banner */}
              <rect
                x="62"
                y="42"
                width="196"
                height="72"
                rx="16"
                fill="#0D5C63"
                stroke="#FFD200"
                strokeWidth="4"
              />
              <rect
                x="68"
                y="48"
                width="184"
                height="60"
                rx="12"
                fill="none"
                stroke="#FDE047"
                strokeWidth="1.2"
                opacity="0.6"
              />
              <text
                x="160"
                y="68"
                textAnchor="middle"
                fill="#FFD200"
                fontSize="20"
                fontWeight="900"
                fontFamily="sans-serif"
                letterSpacing="1"
              >
                SNAKES
              </text>
              <text
                x="160"
                y="83"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="11"
                fontWeight="900"
                fontFamily="sans-serif"
              >
                AND
              </text>
              <text
                x="160"
                y="102"
                textAnchor="middle"
                fill="#FFD200"
                fontSize="20"
                fontWeight="900"
                fontFamily="sans-serif"
                letterSpacing="1"
              >
                LADDERS
              </text>
            </svg>
          </div>
        </div>

        {/* 2x2 MODE BUTTONS GRID */}
        <div className="w-[88%] space-y-2.5">
          {/* Top Row: PLAY ONLINE | PLAY WITH FRIENDS */}
          <div className="grid grid-cols-2 gap-3.5">
            <div className="flex flex-col items-center">
              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  setCategory('online');
                }}
                className="w-full rounded-2xl border-[3px] border-[#FFD200] bg-gradient-to-b from-[#0d5e63] to-[#083a3e] shadow-[0_6px_14px_rgba(0,0,0,0.45)] overflow-hidden active:scale-95 transition-transform cursor-pointer"
              >
                <div className="h-14 sm:h-16 flex items-center justify-center">
                  <span className="text-2xl sm:text-3xl drop-shadow">🌍</span>
                </div>
                <div className="bg-gradient-to-b from-[#FFD200] to-[#eab308] py-1 px-1 text-center">
                  <span className="text-[11px] sm:text-xs font-black text-white drop-shadow-[0_1.5px_0_#78350F] leading-tight block">
                    PLAY ONLINE
                  </span>
                </div>
              </button>
              <span className="mt-1 text-[10px] font-bold text-emerald-300">۲ · ۴ نفره</span>
            </div>

            <div className="flex flex-col items-center">
              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  setCategory('friends');
                }}
                className="w-full rounded-2xl border-[3px] border-[#FFD200] bg-gradient-to-b from-[#0d5e63] to-[#083a3e] shadow-[0_6px_14px_rgba(0,0,0,0.45)] overflow-hidden active:scale-95 transition-transform cursor-pointer"
              >
                <div className="h-14 sm:h-16 flex items-center justify-center">
                  <span className="text-2xl sm:text-3xl drop-shadow">❤️</span>
                </div>
                <div className="bg-gradient-to-b from-[#FFD200] to-[#eab308] py-1 px-1 text-center">
                  <span className="text-[11px] sm:text-xs font-black text-white drop-shadow-[0_1.5px_0_#78350F] leading-tight block">
                    PLAY WITH FRIENDS
                  </span>
                </div>
              </button>
              <span className="mt-1 text-[10px] font-bold text-emerald-300">۲ · ۳ · ۴ · ۶ نفره</span>
            </div>
          </div>

          {/* Second Row: COMPUTER | PASS N PLAY */}
          <div className="grid grid-cols-2 gap-3.5">
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                setCategory('computer');
              }}
              className="w-full rounded-2xl border-[3px] border-[#FFD200] bg-gradient-to-b from-[#0d5e63] to-[#083a3e] shadow-[0_6px_14px_rgba(0,0,0,0.45)] overflow-hidden active:scale-95 transition-transform cursor-pointer"
            >
              <div className="h-14 sm:h-16 flex items-center justify-center">
                <div className="w-9 h-11 rounded-lg bg-[#FFD200] border-2 border-amber-800 flex items-center justify-center shadow">
                  <span className="text-xs font-black text-slate-950">VS</span>
                </div>
              </div>
              <div className="bg-gradient-to-b from-[#FFD200] to-[#eab308] py-1 px-1 text-center">
                <span className="text-xs font-black text-white drop-shadow-[0_1.5px_0_#78350F] whitespace-nowrap">
                  COMPUTER
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                setCategory('pass_n_play');
              }}
              className="w-full rounded-2xl border-[3px] border-[#FFD200] bg-gradient-to-b from-[#0d5e63] to-[#083a3e] shadow-[0_6px_14px_rgba(0,0,0,0.45)] overflow-hidden active:scale-95 transition-transform cursor-pointer"
            >
              <div className="h-14 sm:h-16 flex items-center justify-center">
                <span className="text-2xl sm:text-3xl drop-shadow">🎲</span>
              </div>
              <div className="bg-gradient-to-b from-[#FFD200] to-[#eab308] py-1 px-1 text-center">
                <span className="text-xs font-black text-white drop-shadow-[0_1.5px_0_#78350F] whitespace-nowrap">
                  PASS N PLAY
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* 3 ROUNDED ACTION BUTTONS: PODIUM | SETTINGS | LUDO SWITCHER */}
        <div className="w-[82%] flex items-center justify-center gap-4 py-2 relative">
          {/* Podium / Stats */}
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onOpenStats();
            }}
            title="رکوردها و جدول امتیازات"
            className="w-16 h-16 rounded-2xl bg-gradient-to-b from-[#0d5e63] to-[#083a3e] border-[3px] border-[#FFD200] shadow-xl flex flex-col items-center justify-center active:scale-95 transition-transform cursor-pointer"
          >
            <span className="text-[10px] leading-none">👑</span>
            <div className="flex items-end gap-0.5 mt-0.5">
              <span className="px-1 py-0.5 bg-[#FFD200] text-slate-950 text-[9px] font-black rounded-t">2</span>
              <span className="px-1 py-1 bg-[#FFD200] text-slate-950 text-[10px] font-black rounded-t">1</span>
              <span className="px-1 py-0.5 bg-[#FFD200] text-slate-950 text-[9px] font-black rounded-t">3</span>
            </div>
          </button>

          {/* Settings Gears */}
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onOpenSettings();
            }}
            title="تنظیمات"
            className="w-16 h-16 rounded-2xl bg-gradient-to-b from-[#0d5e63] to-[#083a3e] border-[3px] border-[#FFD200] shadow-xl flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
          >
            <Settings className="w-8 h-8 text-[#FFD200]" />
          </button>

          {/* Switch back to LUDO Section */}
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onSwitchToLudo();
            }}
            title="ورود به بخش منچ (LUDO)"
            className="w-16 h-16 rounded-2xl bg-gradient-to-b from-[#0d5e63] to-[#083a3e] border-[3px] border-[#FFD200] shadow-xl p-1.5 flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
          >
            <div className="w-full h-full rounded-lg bg-white border border-black/40 grid grid-cols-2 grid-rows-2 p-0.5 gap-0.5 relative">
              <div className="bg-[#E52521] rounded-xs" />
              <div className="bg-[#009A44] rounded-xs" />
              <div className="bg-[#1EA7FD] rounded-xs" />
              <div className="bg-[#FFD200] rounded-xs" />
              <span className="absolute inset-0 flex items-center justify-center text-[9px] font-black text-slate-950 bg-white/85 rounded-md m-auto w-fit h-fit px-1">
                LUDO
              </span>
            </div>
          </button>
        </div>

        {/* Bottom-Right SPIN Wheel */}
        <button
          type="button"
          onClick={() => {
            soundManager.playClick();
            setIsSpinOpen(true);
          }}
          title="گردونه شانس روزانه"
          className="absolute right-3 bottom-2 flex flex-col items-center active:scale-95 transition-transform cursor-pointer z-30"
        >
          <div className="relative w-12 h-12 rounded-full bg-gradient-to-tr from-red-500 via-yellow-400 to-sky-500 border-[3px] border-[#FFD200] shadow-xl flex items-center justify-center">
            <span className="px-1.5 py-0.5 rounded bg-slate-950/80 text-[#FFD200] text-[9px] font-black tracking-wider">
              SPIN
            </span>
            {canSpinToday && (
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-white animate-pulse" />
            )}
          </div>
        </button>
      </main>

      {/* BOTTOM 5-TAB BAR (Teal matching screenshot): HOME | FRIENDS | SOCIAL | INVENTORY | STORE */}
      <nav
        dir="ltr"
        className="relative z-30 w-full max-w-[480px] bg-gradient-to-b from-[#0f5c61] to-[#08383b] border-t-2 border-emerald-400/40 grid grid-cols-5 items-end pt-1 pb-1.5 px-1 shadow-[0_-6px_20px_rgba(0,0,0,0.5)]"
      >
        <button
          type="button"
          onClick={() => {
            soundManager.playClick();
            setActiveTab('home');
          }}
          className={`flex flex-col items-center justify-center py-1.5 rounded-t-xl transition-all cursor-pointer ${
            activeTab === 'home'
              ? 'bg-gradient-to-b from-emerald-300/35 to-transparent border-t-2 border-white text-white'
              : 'text-emerald-100 hover:text-white'
          }`}
        >
          <Home className="w-5 h-5 text-[#FFD200]" />
          <span className="text-[10px] font-black mt-0.5">HOME</span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundManager.playClick();
            setActiveTab('friends');
            setCategory('friends');
          }}
          className="flex flex-col items-center justify-center py-1.5 text-emerald-100 hover:text-white transition-all cursor-pointer"
        >
          <Users className="w-5 h-5 text-sky-200" />
          <span className="text-[10px] font-black mt-0.5">FRIENDS</span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundManager.playClick();
            setActiveTab('social');
            onOpenStats();
          }}
          className="flex flex-col items-center justify-center py-1.5 text-emerald-100 hover:text-white transition-all cursor-pointer"
        >
          <MessageCircle className="w-5 h-5 text-[#FFD200]" />
          <span className="text-[10px] font-black mt-0.5">SOCIAL</span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundManager.playClick();
            setActiveTab('inventory');
            setShopTab('inventory');
          }}
          className="flex flex-col items-center justify-center py-1.5 text-emerald-100 hover:text-white transition-all cursor-pointer"
        >
          <Dices className="w-5 h-5 text-amber-300" />
          <span className="text-[10px] font-black mt-0.5">INVENTORY</span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundManager.playClick();
            setActiveTab('store');
            setShopTab('shop');
          }}
          className="flex flex-col items-center justify-center py-1.5 text-emerald-100 hover:text-white transition-all cursor-pointer"
        >
          <ShoppingCart className="w-5 h-5 text-[#FFD200]" />
          <span className="text-[10px] font-black mt-0.5">STORE</span>
        </button>
      </nav>

      {/* SUB-MODALS */}
      <SnakesModeModal
        category={category}
        coins={profile.coins}
        onOpenOnlineRooms={(tab) => onOpenOnlineRooms(tab, 'snakes')}
        onClose={() => {
          setCategory(null);
          setActiveTab('home');
        }}
        onStartMatch={(cfg) => {
          setCategory(null);
          onStartSnakesMatch(cfg);
        }}
      />

      <SpinWheelModal
        isOpen={isSpinOpen}
        lastSpinAt={profile.lastSpinAt}
        onClose={() => setIsSpinOpen(false)}
        onReward={(coins, diamonds) => {
          onUpdateProfile({
            ...profile,
            coins: profile.coins + coins,
            diamonds: profile.diamonds + diamonds,
            lastSpinAt: Date.now(),
          });
        }}
      />

      <ShopInventoryModal
        isOpen={shopTab !== null}
        initialTab={shopTab || 'shop'}
        profile={profile}
        onUpdateProfile={onUpdateProfile}
        onClose={() => {
          setShopTab(null);
          setActiveTab('home');
        }}
      />

      <TournamentAddaModal
        kind={extraModal}
        profile={profile}
        onUpdateProfile={onUpdateProfile}
        onStartMode={() => onSwitchToLudo()}
        onClose={() => setExtraModal(null)}
      />
    </div>
  );
};
