import React, { useState, useEffect } from 'react';
import {
  Settings,
  Mail,
  ShoppingCart,
  Plus,
  HelpCircle,
  Home,
  CalendarCheck,
  Mic,
  MessageCircle,
  Dices,
  Music,
} from 'lucide-react';
import { AIDifficulty, GameMode, PlayerProfile } from '../types/game';
import { soundManager } from '../utils/audio';
import { SPIN_COOLDOWN_MS, syncMissionReset } from '../utils/playerProfile';
import { LobbyCategory, ModePickerModal } from './lobby/ModePickerModal';
import { SpinWheelModal } from './lobby/SpinWheelModal';
import { ShopInventoryModal } from './lobby/ShopInventoryModal';
import { MissionsEventsModal, RewardModalKind } from './lobby/MissionsEventsModal';
import { ExtraLobbyModalKind, TournamentAddaModal } from './lobby/TournamentAddaModal';

interface MainMenuProps {
  profile: PlayerProfile;
  musicEnabled: boolean;
  onToggleMusic: () => void;
  onUpdateProfile: (next: PlayerProfile) => void;
  onSelectMode: (
    mode: GameMode,
    options?: { entryFee?: number; aiDifficulty?: AIDifficulty; isQuick?: boolean }
  ) => void;
  onOpenSnakesSection: () => void;
  onOpenOnlineRooms: (tab: 'create' | 'join', gameType?: 'ludo' | 'snakes') => void;
  onOpenRules: () => void;
  onOpenSettings: () => void;
  onOpenStats: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  profile,
  musicEnabled,
  onToggleMusic,
  onUpdateProfile,
  onSelectMode,
  onOpenSnakesSection,
  onOpenOnlineRooms,
  onOpenRules,
  onOpenSettings,
  onOpenStats,
}) => {
  const [modeCategory, setModeCategory] = useState<LobbyCategory | null>(null);
  const [isSpinOpen, setIsSpinOpen] = useState(false);
  const [shopTab, setShopTab] = useState<'shop' | 'inventory' | null>(null);
  const [rewardModal, setRewardModal] = useState<RewardModalKind>(null);
  const [extraModal, setExtraModal] = useState<ExtraLobbyModalKind>(null);
  const [activeBottomTab, setActiveBottomTab] = useState<'home' | 'event' | 'adda' | 'inventory' | 'social'>('home');

  useEffect(() => {
    const synced = syncMissionReset(profile);
    if (synced !== profile) {
      onUpdateProfile(synced);
    }
  }, [profile, onUpdateProfile]);

  const unclaimedInboxCount = Math.max(0, 2 - profile.claimedInboxIds.length);
  const readyMissionCount = profile.missions.filter((m) => !m.claimed && m.progress >= m.target).length;
  const canSpinToday = Date.now() - (profile.lastSpinAt || 0) >= SPIN_COOLDOWN_MS;

  const xpPercent = Math.min(100, Math.round((profile.xp / (profile.level * 100)) * 100));

  return (
    <div className="min-h-screen w-full ludo-screen-bg flex flex-col items-center justify-between relative overflow-hidden select-none">
      {/* Subtle geometric board background overlay matching screenshot */}
      <div
        className="absolute inset-0 opacity-[0.07] pointer-events-none"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='120' height='120' viewBox='0 0 120 120' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' stroke='%23ffffff' stroke-width='1.5'%3E%3Crect x='10' y='10' width='40' height='40' rx='6'/%3E%3Ccircle cx='30' cy='30' r='8'/%3E%3Crect x='70' y='10' width='40' height='40' rx='6'/%3E%3Crect x='10' y='70' width='40' height='40' rx='6'/%3E%3Cpath d='M75 75h30v30H75z'/%3E%3C/g%3E%3C/svg%3E")`,
          backgroundSize: '120px 120px',
        }}
      />

      {/* TOP STATUS BAR */}
      <header
        dir="ltr"
        className="relative z-30 w-full max-w-[480px] bg-gradient-to-b from-[#174ca1] to-[#0f3678] border-b-[3px] border-[#FFD200] px-2.5 py-2 shadow-xl flex items-center justify-between gap-2"
      >
        {/* Left: Avatar + Level + Settings + Mail */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setExtraModal('profile');
            }}
            className="relative group cursor-pointer"
            title={profile.playerName}
          >
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-gradient-to-b from-slate-200 to-slate-400 border-2 border-[#FFD200] shadow-md flex items-center justify-center overflow-hidden">
              <svg viewBox="0 0 24 24" className="w-8 h-8 text-slate-500 mt-1" fill="currentColor">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21c0-4 3.5-6.5 8-6.5s8 2.5 8 6.5" />
              </svg>
            </div>
            {/* Level Star Badge */}
            <div className="absolute -bottom-1.5 -left-1.5 w-5 h-5 flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-5 h-5 text-[#FFD200] drop-shadow" fill="currentColor">
                <polygon points="12 2 15.1 8.3 22 9.3 17 14.1 18.2 21 12 17.8 5.8 21 7 14.1 2 9.3 8.9 8.3" stroke="#92400E" strokeWidth="1.5" />
              </svg>
              <span className="absolute text-[9px] font-black text-slate-950 leading-none pt-0.5 tabular-nums">
                {profile.level}
              </span>
            </div>
            {/* XP thin meter */}
            <div className="w-10 h-1 rounded-full bg-slate-950/70 mt-1 overflow-hidden border border-[#FFD200]/40">
              <div className="h-full bg-[#FFD200]" style={{ width: `${xpPercent}%` }} />
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onOpenSettings();
            }}
            aria-label="تنظیمات"
            className="p-1.5 rounded-xl bg-slate-950/35 hover:bg-slate-900/60 text-sky-100 border border-white/15 active:scale-95 transition-all cursor-pointer"
          >
            <Settings className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => {
              onToggleMusic();
              soundManager.playClick();
            }}
            aria-label="موسیقی"
            title={musicEnabled ? 'قطع موسیقی' : 'پخش موسیقی'}
            className={`p-1.5 rounded-xl bg-slate-950/35 hover:bg-slate-900/60 border active:scale-95 transition-all cursor-pointer ${
              musicEnabled ? 'text-emerald-300 border-emerald-400/50' : 'text-slate-400 border-white/15'
            }`}
          >
            <Music className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setRewardModal('inbox');
            }}
            aria-label="پیام‌ها"
            className="relative p-1.5 rounded-xl bg-[#e3b12d]/20 hover:bg-[#e3b12d]/35 text-[#FFD200] border border-[#FFD200]/40 active:scale-95 transition-all cursor-pointer"
          >
            <Mail className="w-5 h-5" />
            {unclaimedInboxCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-600 text-white text-[9px] font-black flex items-center justify-center border border-white">
                !
              </span>
            )}
          </button>
        </div>

        {/* Right: Diamonds + Coins + Cart */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Diamonds */}
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setShopTab('shop');
            }}
            className="flex items-center gap-1 bg-slate-950/65 border border-sky-400/50 rounded-lg pl-1.5 pr-0.5 py-0.5 shadow-inner cursor-pointer hover:border-[#FFD200]"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 text-sky-400 shrink-0" fill="currentColor">
              <polygon points="12,2 22,9 12,22 2,9" stroke="#BAE6FD" strokeWidth="1.2" />
            </svg>
            <span className="text-xs font-black text-white tabular-nums px-1">
              {profile.diamonds.toLocaleString('en-US')}
            </span>
            <span className="w-5 h-5 rounded bg-emerald-500 text-white flex items-center justify-center shadow">
              <Plus className="w-3.5 h-3.5 stroke-[3]" />
            </span>
          </button>

          {/* Coins */}
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setShopTab('shop');
            }}
            className="flex items-center gap-1 bg-slate-950/65 border border-[#FFD200]/50 rounded-lg pl-1.5 pr-0.5 py-0.5 shadow-inner cursor-pointer hover:border-[#FFD200]"
          >
            <span className="w-4 h-4 rounded-full bg-gradient-to-b from-yellow-300 to-amber-500 border border-amber-800 shrink-0" />
            <span className="text-xs font-black text-white tabular-nums px-1">
              {profile.coins.toLocaleString('en-US')}
            </span>
            <span className="w-5 h-5 rounded bg-emerald-500 text-white flex items-center justify-center shadow">
              <Plus className="w-3.5 h-3.5 stroke-[3]" />
            </span>
          </button>

          {/* Cart */}
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setShopTab('shop');
            }}
            aria-label="فروشگاه"
            className="p-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 text-[#FFD200] border border-[#FFD200]/50 active:scale-95 transition-all cursor-pointer"
          >
            <ShoppingCart className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>
      </header>

      {/* MAIN LOBBY CONTENT */}
      <main
        dir="ltr"
        className="relative z-20 w-full max-w-[480px] flex-1 flex flex-col items-center justify-between px-3 py-2"
      >
        {/* Side Floating Action Columns */}
        {/* LEFT COLUMN: K King Club */}
        <div className="absolute left-2.5 top-3 flex flex-col items-center gap-3 z-30">
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setExtraModal('king_club');
            }}
            className="w-11 h-11 rounded-full bg-gradient-to-b from-[#FFD200] via-amber-500 to-amber-700 border-2 border-yellow-200 shadow-lg flex flex-col items-center justify-center active:scale-95 transition-transform cursor-pointer"
            title="باشگاه پادشاهان"
          >
            <span className="text-[8px] leading-none">👑</span>
            <span className="text-sm font-black text-slate-950 leading-none font-serif">K</span>
          </button>
        </div>

        {/* RIGHT COLUMN: Target Missions, Yellow Cube Tips */}
        <div className="absolute right-2.5 top-3 flex flex-col items-center gap-3 z-30">
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setRewardModal('missions');
            }}
            className="relative w-11 h-11 rounded-full bg-white border-[3px] border-red-600 shadow-lg flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
            title="ماموریت‌های روزانه"
          >
            <div className="w-6 h-6 rounded-full border-[3px] border-red-600 flex items-center justify-center">
              <div className="w-2.5 h-2.5 rounded-full bg-red-600" />
            </div>
            {readyMissionCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 text-slate-950 text-[9px] font-black flex items-center justify-center border border-white">
                {readyMissionCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onOpenRules();
            }}
            className="w-11 h-11 rounded-xl bg-gradient-to-br from-yellow-300 via-amber-400 to-amber-500 border-2 border-amber-800 shadow-lg flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
            title="راهنمای سریع"
          >
            <span className="text-lg font-black text-slate-950">?</span>
          </button>
        </div>

        {/* CENTER HERO: ? Bubble + LUDO KING Crown & Isometric Board Emblem */}
        <div className="w-full flex flex-col items-center pt-1">
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onOpenRules();
            }}
            aria-label="قوانین بازی"
            className="mb-1 px-2.5 py-1 rounded-xl bg-[#0e3675] border-2 border-[#FFD200] text-[#FFD200] shadow-md hover:brightness-110 active:scale-95 transition-all cursor-pointer"
          >
            <HelpCircle className="w-5 h-5" />
          </button>

          {/* Custom Crisp LUDO KING Style Centerpiece SVG */}
          <div className="relative w-64 sm:w-72 flex flex-col items-center">
            <svg viewBox="0 0 320 175" className="w-full h-auto drop-shadow-[0_10px_18px_rgba(0,0,0,0.55)]">
              {/* KING Serif Text */}
              <text x="236" y="25" fill="#FFD200" fontSize="16" fontWeight="900" fontFamily="serif" letterSpacing="2">
                KING
              </text>

              {/* Golden Crown tilted above L */}
              <g transform="translate(52, -2) rotate(-18 30 25)">
                <path
                  d="M8 36 L4 12 L20 22 L30 6 L40 22 L56 12 L52 36 Z"
                  fill="#FFD200"
                  stroke="#92400E"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
                <circle cx="4" cy="11" r="3" fill="#FEF08A" />
                <circle cx="30" cy="5" r="3.5" fill="#FEF08A" />
                <circle cx="56" cy="11" r="3" fill="#FEF08A" />
              </g>

              {/* L-U-D-O Glossy Colored Circles */}
              {[
                { char: 'L', bg: '#1EA7FD', x: 76 },
                { char: 'U', bg: '#E52521', x: 132 },
                { char: 'D', bg: '#009A44', x: 188 },
                { char: 'O', bg: '#FFD200', x: 244 },
              ].map((item) => (
                <g key={item.char} transform={`translate(${item.x}, 54)`}>
                  <circle cx="0" cy="0" r="24" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
                  <circle cx="0" cy="0" r="20" fill={item.bg} />
                  <text
                    x="0"
                    y="2"
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="#FFFFFF"
                    stroke="#0F172A"
                    strokeWidth="1.5"
                    fontSize="26"
                    fontWeight="900"
                    fontFamily="sans-serif"
                  >
                    {item.char}
                  </text>
                </g>
              ))}

              {/* Isometric Mini Ludo Board Base */}
              <g transform="translate(160, 128)">
                <polygon
                  points="-108,24 108,24 80,-22 -80,-22"
                  fill="#FFFFFF"
                  stroke="#0F172A"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
                {/* 4 Colored Quadrants on mini isometric board */}
                <polygon points="-75,-18 -14,-18 -20,2 -88,2" fill="#E52521" opacity="0.92" />
                <polygon points="14,-18 75,-18 88,2 20,2" fill="#009A44" opacity="0.92" />
                <polygon points="-90,5 -22,5 -28,21 -102,21" fill="#1EA7FD" opacity="0.92" />
                <polygon points="22,5 90,5 102,21 28,21" fill="#FFD200" opacity="0.92" />
                {/* Cross track lines */}
                <polygon points="-14,-18 14,-18 28,21 -28,21" fill="#F8FAFC" stroke="#334155" strokeWidth="1" />
                <line x1="-88" y1="3" x2="88" y2="3" stroke="#334155" strokeWidth="1.5" />
              </g>

              {/* 4 Pawns flanking the mini board */}
              {/* Red back-left */}
              <g transform="translate(88, 95)">
                <path d="M-8,22 L8,22 L4,4 L-4,4 Z" fill="#E52521" stroke="#450A0A" strokeWidth="1.5" />
                <circle cx="0" cy="0" r="6" fill="#F87171" stroke="#450A0A" strokeWidth="1.5" />
              </g>
              {/* Green back-right */}
              <g transform="translate(232, 95)">
                <path d="M-8,22 L8,22 L4,4 L-4,4 Z" fill="#009A44" stroke="#052E16" strokeWidth="1.5" />
                <circle cx="0" cy="0" r="6" fill="#4ADE80" stroke="#052E16" strokeWidth="1.5" />
              </g>
              {/* Blue front-left */}
              <g transform="translate(56, 122)">
                <path d="M-13,34 L13,34 L7,8 L-7,8 Z" fill="#1EA7FD" stroke="#0C4A6E" strokeWidth="2" />
                <circle cx="0" cy="0" r="10" fill="#60A5FA" stroke="#0C4A6E" strokeWidth="2" />
              </g>
              {/* Yellow front-right */}
              <g transform="translate(264, 122)">
                <path d="M-13,34 L13,34 L7,8 L-7,8 Z" fill="#FFD200" stroke="#713F12" strokeWidth="2" />
                <circle cx="0" cy="0" r="10" fill="#FEF08A" stroke="#713F12" strokeWidth="2" />
              </g>

              {/* Center Tilted White Die */}
              <g transform="translate(160, 118) rotate(-14)">
                <rect x="-15" y="-15" width="30" height="30" rx="6" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
                <circle cx="-7" cy="-7" r="2.6" fill="#0F172A" />
                <circle cx="7" cy="-7" r="2.6" fill="#0F172A" />
                <circle cx="0" cy="0" r="2.6" fill="#0F172A" />
                <circle cx="-7" cy="7" r="2.6" fill="#0F172A" />
                <circle cx="7" cy="7" r="2.6" fill="#0F172A" />
              </g>
            </svg>
          </div>
        </div>

        {/* ROW 1: ONLINE | TEAM UP | FRIENDS */}
        <div className="w-full grid grid-cols-3 gap-2.5 px-1">
          {/* ONLINE */}
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setModeCategory('online');
            }}
            className="flex flex-col items-center group cursor-pointer active:scale-95 transition-transform"
          >
            <div className="w-full rounded-2xl border-[3px] border-[#FFD200] bg-gradient-to-b from-[#174b9e] to-[#0b2a5e] shadow-[0_6px_12px_rgba(0,0,0,0.45)] overflow-hidden">
              <div className="h-14 sm:h-16 flex items-center justify-center relative">
                <span className="text-2xl sm:text-3xl drop-shadow">🌍</span>
              </div>
              <div className="bg-gradient-to-b from-[#FFD200] to-[#eab308] py-1 px-1 text-center border-t-2 border-amber-700/30">
                <span className="text-xs sm:text-sm font-black text-white drop-shadow-[0_1.5px_0_#78350F] tracking-wide whitespace-nowrap">
                  ONLINE
                </span>
              </div>
            </div>
            <span className="mt-1 text-[10px] font-bold text-emerald-300">۲ · ۴ نفره</span>
          </button>

          {/* TEAM UP (2VS2 / 3VS3) */}
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setModeCategory('team_up');
            }}
            className="flex flex-col items-center group cursor-pointer active:scale-95 transition-transform"
          >
            <div className="w-full rounded-2xl border-[3px] border-[#FFD200] bg-gradient-to-b from-[#174b9e] to-[#0b2a5e] shadow-[0_6px_12px_rgba(0,0,0,0.45)] overflow-hidden">
              <div className="h-14 sm:h-16 flex items-center justify-center relative">
                <span className="text-2xl sm:text-3xl drop-shadow">⚔️</span>
              </div>
              <div className="bg-gradient-to-b from-[#FFD200] to-[#eab308] py-1 px-1 text-center border-t-2 border-amber-700/30">
                <span className="text-xs sm:text-sm font-black text-white drop-shadow-[0_1.5px_0_#78350F] tracking-wide whitespace-nowrap">
                  TEAM UP
                </span>
              </div>
            </div>
            <span className="mt-1 text-[10px] font-bold text-emerald-300">2VS2 · 3VS3</span>
          </button>

          {/* FRIENDS (2P, 4P, 6P) */}
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setModeCategory('friends');
            }}
            className="flex flex-col items-center group cursor-pointer active:scale-95 transition-transform"
          >
            <div className="w-full rounded-2xl border-[3px] border-[#FFD200] bg-gradient-to-b from-[#174b9e] to-[#0b2a5e] shadow-[0_6px_12px_rgba(0,0,0,0.45)] overflow-hidden">
              <div className="h-14 sm:h-16 flex items-center justify-center relative">
                <span className="text-2xl sm:text-3xl drop-shadow">❤️</span>
              </div>
              <div className="bg-gradient-to-b from-[#FFD200] to-[#eab308] py-1 px-1 text-center border-t-2 border-amber-700/30">
                <span className="text-xs sm:text-sm font-black text-white drop-shadow-[0_1.5px_0_#78350F] tracking-wide whitespace-nowrap">
                  FRIENDS
                </span>
              </div>
            </div>
            <span className="mt-1 text-[10px] font-bold text-emerald-300">۲ · ۴ · ۶ نفره</span>
          </button>
        </div>

        {/* ROW 2: COMPUTER | PASS N PLAY */}
        <div className="w-[86%] grid grid-cols-2 gap-3.5 mt-1">
          {/* COMPUTER (bot1, bot2, bot3) */}
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setModeCategory('computer');
            }}
            className="rounded-2xl border-[3px] border-[#FFD200] bg-gradient-to-b from-[#174b9e] to-[#0b2a5e] shadow-[0_6px_12px_rgba(0,0,0,0.45)] overflow-hidden active:scale-95 transition-transform cursor-pointer"
          >
            <div className="h-14 sm:h-16 flex items-center justify-center">
              <div className="w-9 h-11 rounded-lg bg-[#FFD200] border-2 border-amber-800 flex items-center justify-center shadow">
                <span className="text-xs font-black text-slate-950">VS</span>
              </div>
            </div>
            <div className="bg-gradient-to-b from-[#FFD200] to-[#eab308] py-1 px-1 text-center border-t-2 border-amber-700/30">
              <span className="text-xs sm:text-sm font-black text-white drop-shadow-[0_1.5px_0_#78350F] tracking-wide whitespace-nowrap">
                COMPUTER
              </span>
            </div>
          </button>

          {/* PASS N PLAY */}
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setModeCategory('pass_n_play');
            }}
            className="rounded-2xl border-[3px] border-[#FFD200] bg-gradient-to-b from-[#174b9e] to-[#0b2a5e] shadow-[0_6px_12px_rgba(0,0,0,0.45)] overflow-hidden active:scale-95 transition-transform cursor-pointer"
          >
            <div className="h-14 sm:h-16 flex items-center justify-center">
              <span className="text-2xl sm:text-3xl drop-shadow">🎲</span>
            </div>
            <div className="bg-gradient-to-b from-[#FFD200] to-[#eab308] py-1 px-1 text-center border-t-2 border-amber-700/30">
              <span className="text-xs sm:text-sm font-black text-white drop-shadow-[0_1.5px_0_#78350F] tracking-wide whitespace-nowrap">
                PASS N PLAY
              </span>
            </div>
          </button>
        </div>

        {/* TOURNAMENT & SEASON 27 + SNAKES & LADDERS + SPIN */}
        <div className="w-full relative flex flex-col items-center justify-center py-2">
          {/* Tournament Emblem */}
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setExtraModal('tournament');
            }}
            className="flex flex-col items-center active:scale-95 transition-transform cursor-pointer"
          >
            <div className="text-xl leading-none drop-shadow">👑</div>
            <div className="px-4 py-1 rounded-xl bg-gradient-to-b from-[#174b9e] to-[#09204a] border-2 border-[#FFD200] shadow-lg">
              <span className="text-sm sm:text-base font-black text-[#FFD200] tracking-wider drop-shadow">
                TOURNAMENT
              </span>
            </div>
          </button>

          {/* Season 27 Coming Soon Banner */}
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setExtraModal('tournament');
            }}
            className="mt-2 flex items-center bg-gradient-to-r from-[#174b9e] via-[#1d5ec4] to-[#174b9e] border-2 border-[#FFD200] rounded-xl px-3 py-1 shadow-lg active:scale-95 transition-transform cursor-pointer"
          >
            <span className="px-2 py-0.5 rounded-lg bg-purple-700 border border-[#FFD200] text-[10px] font-black text-[#FFD200] mr-2">
              SEASON 27
            </span>
            <span className="text-xs font-black text-white">Coming soon!</span>
          </button>

          {/* Right: Switch to Snakes & Ladders Section */}
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onOpenSnakesSection();
            }}
            title="بخش مار و پله"
            className="absolute right-2 top-2 w-13 h-13 rounded-2xl bg-gradient-to-b from-amber-200 to-amber-400 border-[3px] border-[#FFD200] shadow-xl flex flex-col items-center justify-center active:scale-95 transition-transform cursor-pointer"
          >
            <span className="text-xl leading-none">🐍</span>
            <span className="text-[9px] font-black text-slate-950 leading-none mt-0.5">مار و پله</span>
          </button>

          {/* Bottom-Right: SPIN Wheel Button */}
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setIsSpinOpen(true);
            }}
            title="گردونه شانس روزانه"
            className="absolute right-2 -bottom-1 flex flex-col items-center active:scale-95 transition-transform cursor-pointer"
          >
            <div className="relative w-11 h-11 rounded-full bg-gradient-to-tr from-red-500 via-yellow-400 to-sky-500 border-[3px] border-[#FFD200] shadow-xl flex items-center justify-center">
              <span className="px-1.5 py-0.5 rounded bg-slate-950/80 text-[#FFD200] text-[9px] font-black tracking-wider">
                SPIN
              </span>
              {canSpinToday && (
                <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-white animate-pulse" />
              )}
            </div>
          </button>
        </div>
      </main>

      {/* BOTTOM 5-TAB BAR: HOME | EVENT | ADDA | INVENTORY | SOCIAL */}
      <nav
        dir="ltr"
        className="relative z-30 w-full max-w-[480px] bg-gradient-to-b from-[#174b9e] to-[#0a275c] border-t-2 border-sky-400/50 grid grid-cols-5 items-end pt-1 pb-1.5 px-1 shadow-[0_-6px_20px_rgba(0,0,0,0.5)]"
      >
        {/* HOME */}
        <button
          type="button"
          onClick={() => {
            soundManager.playClick();
            setActiveBottomTab('home');
          }}
          className={`flex flex-col items-center justify-center py-1.5 rounded-t-xl transition-all cursor-pointer ${
            activeBottomTab === 'home'
              ? 'bg-gradient-to-b from-sky-400/40 to-transparent border-t-2 border-white text-white'
              : 'text-sky-200 hover:text-white'
          }`}
        >
          <Home className="w-5 h-5 text-[#FFD200]" />
          <span className="text-[10px] font-black mt-0.5">HOME</span>
        </button>

        {/* EVENT */}
        <button
          type="button"
          onClick={() => {
            soundManager.playClick();
            setActiveBottomTab('event');
            setRewardModal('missions');
          }}
          className="relative flex flex-col items-center justify-center py-1.5 text-sky-200 hover:text-white transition-all cursor-pointer"
        >
          <CalendarCheck className="w-5 h-5 text-sky-100" />
          <span className="text-[10px] font-black mt-0.5">EVENT</span>
          {readyMissionCount > 0 && (
            <span className="absolute top-1 right-4 w-3.5 h-3.5 rounded-full bg-red-600 text-white text-[8px] font-black flex items-center justify-center">
              !
            </span>
          )}
        </button>

        {/* ADDA (Online Friends Room Lounge) */}
        <button
          type="button"
          onClick={() => {
            soundManager.playClick();
            onOpenOnlineRooms('create', 'ludo');
          }}
          className="relative flex flex-col items-center justify-center py-1 text-white transition-all cursor-pointer"
        >
          <span className="absolute -top-3 left-1 bg-rose-600 text-white text-[8px] font-black px-1.5 py-0.5 rounded-md shadow">
            NEW
          </span>
          <div className="-mt-4 w-11 h-11 rounded-full bg-gradient-to-b from-[#1f62c9] to-[#0c2d68] border-2 border-[#FFD200] flex items-center justify-center shadow-lg">
            <Mic className="w-5 h-5 text-[#FFD200]" />
          </div>
          <span className="text-[10px] font-black mt-0.5">ADDA</span>
        </button>

        {/* INVENTORY */}
        <button
          type="button"
          onClick={() => {
            soundManager.playClick();
            setActiveBottomTab('inventory');
            setShopTab('inventory');
          }}
          className="flex flex-col items-center justify-center py-1.5 text-sky-200 hover:text-white transition-all cursor-pointer"
        >
          <Dices className="w-5 h-5 text-amber-300" />
          <span className="text-[10px] font-black mt-0.5">INVENTORY</span>
        </button>

        {/* SOCIAL */}
        <button
          type="button"
          onClick={() => {
            soundManager.playClick();
            setActiveBottomTab('social');
            onOpenStats();
          }}
          className="flex flex-col items-center justify-center py-1.5 text-sky-200 hover:text-white transition-all cursor-pointer"
        >
          <MessageCircle className="w-5 h-5 text-sky-100" />
          <span className="text-[10px] font-black mt-0.5">SOCIAL</span>
        </button>
      </nav>

      {/* SUB-MODALS */}
      <ModePickerModal
        category={modeCategory}
        coins={profile.coins}
        selectedPinStyle={profile.selectedPinStyle}
        selectedBoardTheme={profile.selectedBoardTheme}
        ownedPinStyles={profile.ownedPinStyles}
        ownedBoardThemes={profile.ownedBoardThemes}
        onUpdateAppearance={(pinStyle, boardTheme) =>
          onUpdateProfile({
            ...profile,
            selectedPinStyle: profile.ownedPinStyles.includes(pinStyle)
              ? pinStyle
              : profile.selectedPinStyle,
            selectedBoardTheme: profile.ownedBoardThemes.includes(boardTheme)
              ? boardTheme
              : profile.selectedBoardTheme,
          })
        }
        onOpenRules={onOpenRules}
        onOpenOnlineRooms={(tab) => onOpenOnlineRooms(tab, 'ludo')}
        onClose={() => setModeCategory(null)}
        onStartMatch={(mode, opts) => {
          setModeCategory(null);
          onSelectMode(mode, opts);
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
          setActiveBottomTab('home');
        }}
      />

      <MissionsEventsModal
        kind={rewardModal}
        profile={profile}
        onUpdateProfile={onUpdateProfile}
        onClose={() => {
          setRewardModal(null);
          setActiveBottomTab('home');
        }}
      />

      <TournamentAddaModal
        kind={extraModal}
        profile={profile}
        onUpdateProfile={onUpdateProfile}
        onStartMode={(m) => onSelectMode(m)}
        onClose={() => {
          setExtraModal(null);
          setActiveBottomTab('home');
        }}
      />
    </div>
  );
};
