import React, { useState } from 'react';
import { X, Crown, Trophy, Mic, Copy, Check, User } from 'lucide-react';
import { GameMode, PlayerProfile } from '../../types/game';
import { soundManager } from '../../utils/audio';
import { toPersianDigits } from '../../utils/boardLogic';

export type ExtraLobbyModalKind = 'tournament' | 'adda' | 'king_club' | 'profile' | null;

interface TournamentAddaModalProps {
  kind: ExtraLobbyModalKind;
  profile: PlayerProfile;
  onUpdateProfile: (next: PlayerProfile) => void;
  onStartMode: (mode: GameMode) => void;
  onClose: () => void;
}

export const TournamentAddaModal: React.FC<TournamentAddaModalProps> = ({
  kind,
  profile,
  onUpdateProfile,
  onStartMode,
  onClose,
}) => {
  const [roomCode] = useState(() => Math.floor(100000 + Math.random() * 900000).toString());
  const [copied, setCopied] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile.playerName);

  if (!kind) return null;

  const handleCopy = () => {
    soundManager.playClick();
    navigator.clipboard?.writeText(roomCode).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-sm bg-gradient-to-b from-[#164a9c] to-[#0a275c] border-[3px] border-[#FFD200] rounded-3xl p-5 shadow-2xl text-white">
        <div className="flex items-center justify-between pb-3 border-b border-white/15">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-slate-950/50 border border-white/15 text-[#FFD200]">
              {kind === 'tournament' && <Trophy className="w-5 h-5" />}
              {kind === 'adda' && <Mic className="w-5 h-5" />}
              {kind === 'king_club' && <Crown className="w-5 h-5" />}
              {kind === 'profile' && <User className="w-5 h-5" />}
            </div>
            <h2 className="text-base font-black">
              {kind === 'tournament' && 'تورنمنت فصل ۲۷'}
              {kind === 'adda' && 'اتاق دوستان (ADDA)'}
              {kind === 'king_club' && 'باشگاه پادشاهان (K)'}
              {kind === 'profile' && 'پروفایل بازیکن'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="p-1.5 rounded-full bg-slate-950/50 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {kind === 'tournament' && (
            <>
              <div className="p-4 rounded-2xl bg-slate-950/50 border border-[#FFD200]/40 text-center space-y-2">
                <span className="inline-block px-3 py-1 rounded-lg bg-purple-600 text-white text-xs font-black">
                  SEASON 27
                </span>
                <div className="text-sm font-black text-white">جام حذفی قهرمانان منچ</div>
                <p className="text-xs text-sky-200 leading-relaxed">
                  فصل ۲۷ به زودی آغاز می‌شود! هم‌اکنون می‌توانید در رقابت تمرینی ۴ نفره مقابل bot1، bot2 و bot3 شرکت کنید.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  onClose();
                  onStartMode('vs_bot_4p');
                }}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#FFD200] to-amber-500 text-slate-950 font-black text-sm cursor-pointer"
              >
                شروع مسابقه تمرینی جام
              </button>
            </>
          )}

          {kind === 'adda' && (
            <>
              <div className="p-4 rounded-2xl bg-slate-950/50 border border-white/15 text-center space-y-2">
                <div className="text-xs text-sky-200 font-bold">کد اتاق اختصاصی شما برای دعوت دوستان:</div>
                <div className="flex items-center justify-center gap-2">
                  <span className="text-2xl font-black tracking-widest text-[#FFD200] font-mono">
                    {roomCode}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="p-2 rounded-xl bg-slate-900 border border-white/15 text-white cursor-pointer"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playClick();
                    onClose();
                    onStartMode('friends_4p');
                  }}
                  className="py-2.5 rounded-xl bg-[#FFD200] text-slate-950 font-black text-xs cursor-pointer"
                >
                  شروع میز ۴ نفره
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playClick();
                    onClose();
                    onStartMode('friends_6p');
                  }}
                  className="py-2.5 rounded-xl bg-sky-500 text-white font-black text-xs cursor-pointer"
                >
                  شروع میز ۶ نفره
                </button>
              </div>
            </>
          )}

          {kind === 'king_club' && (
            <div className="p-4 rounded-2xl bg-slate-950/50 border border-[#FFD200]/40 space-y-2.5 text-center">
              <Crown className="w-10 h-10 text-[#FFD200] mx-auto" />
              <div className="text-sm font-black">سطح فعلی شما: {toPersianDigits(profile.level)}</div>
              <div className="w-full h-2.5 rounded-full bg-slate-900 overflow-hidden">
                <div
                  className="h-full bg-[#FFD200]"
                  style={{ width: `${Math.min(100, Math.round((profile.xp / (profile.level * 100)) * 100))}%` }}
                />
              </div>
              <p className="text-xs text-sky-200">
                با پیروزی در هر دست منچ امتیاز تجربه (XP) و سکه پاداش بگیرید و سطح خود را ارتقا دهید.
              </p>
            </div>
          )}

          {kind === 'profile' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-sky-200 mb-1">نام نمایشی شما:</label>
                <input
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-white/20 text-sm text-white focus:outline-none focus:border-[#FFD200]"
                />
              </div>
              <div className="p-3 rounded-xl bg-slate-950/50 flex items-center justify-between text-xs">
                <span>سطح (Level): {toPersianDigits(profile.level)}</span>
                <span className="font-mono text-[#FFD200]">
                  {toPersianDigits(profile.xp)} / {toPersianDigits(profile.level * 100)} XP
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  onUpdateProfile({ ...profile, playerName: nameDraft.trim() || 'بازیکن ۱' });
                  onClose();
                }}
                className="w-full py-2.5 rounded-xl bg-[#FFD200] text-slate-950 font-black text-sm cursor-pointer"
              >
                ذخیره نام
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
