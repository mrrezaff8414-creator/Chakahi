import React, { useEffect, useState } from 'react';
import { X, Target, Mail, Coins, Gem, CheckCircle2, Clock, Lock } from 'lucide-react';
import { PlayerProfile } from '../../types/game';
import { soundManager } from '../../utils/audio';
import { toPersianDigits } from '../../utils/boardLogic';
import { MISSION_COOLDOWN_MS, syncMissionReset } from '../../utils/playerProfile';

export type RewardModalKind = 'missions' | 'inbox' | null;

interface MissionsEventsModalProps {
  kind: RewardModalKind;
  profile: PlayerProfile;
  onUpdateProfile: (next: PlayerProfile) => void;
  onClose: () => void;
}

const INBOX_MESSAGES = [
  {
    id: 'welcome_gift_1',
    title: 'هدیه خوش‌آمدگویی منچ پادشاهی',
    body: '۳۰۰ سکه هدیه شروع برای شرکت در مسابقات مقابل ربات!',
    coins: 300,
    diamonds: 0,
  },
  {
    id: 'season_bonus_27',
    title: 'بسته ویژه فصل ۲۷',
    body: 'بابت همراهی شما ۲۰۰ سکه هدیه به کیف پول شما اختصاص یافت.',
    coins: 200,
    diamonds: 0,
  },
];

function formatSevenDayCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSec / 86400);
  const remSec = totalSec % 86400;
  const hours = Math.floor(remSec / 3600);
  const mins = Math.floor((remSec % 3600) / 60);
  const secs = remSec % 60;
  const pad = (n: number) => n.toString().padStart(2, '0');
  if (days > 0) {
    return `${toPersianDigits(days)} روز و ${toPersianDigits(`${pad(hours)}:${pad(mins)}:${pad(secs)}`)}`;
  }
  return toPersianDigits(`${pad(hours)}:${pad(mins)}:${pad(secs)}`);
}

export const MissionsEventsModal: React.FC<MissionsEventsModalProps> = ({
  kind,
  profile,
  onUpdateProfile,
  onClose,
}) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!kind) return;
    const synced = syncMissionReset(profile);
    if (synced !== profile) {
      onUpdateProfile(synced);
    }
    const timer = setInterval(() => {
      const curr = Date.now();
      setNow(curr);
      if (
        profile.missionsCompletedAt !== null &&
        curr - profile.missionsCompletedAt >= MISSION_COOLDOWN_MS
      ) {
        onUpdateProfile(syncMissionReset(profile));
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [kind, profile, onUpdateProfile]);

  if (!kind) return null;

  const isLocked =
    profile.missionsCompletedAt !== null &&
    now - profile.missionsCompletedAt < MISSION_COOLDOWN_MS;
  const remainingResetMs =
    profile.missionsCompletedAt !== null
      ? Math.max(0, profile.missionsCompletedAt + MISSION_COOLDOWN_MS - now)
      : 0;
  const claimedCount = profile.missions.filter((m) => m.claimed).length;

  const handleClaimMission = (missionId: string) => {
    if (isLocked) return;
    const mission = profile.missions.find((m) => m.id === missionId);
    if (!mission || mission.claimed || mission.progress < mission.target) return;
    soundManager.playWinFanfare();
    const nextMissions = profile.missions.map((m) =>
      m.id === missionId ? { ...m, claimed: true } : m
    );
    const allCompleted = nextMissions.every((m) => m.claimed);

    onUpdateProfile({
      ...profile,
      coins: profile.coins + mission.rewardCoins,
      diamonds: profile.diamonds + (mission.rewardDiamonds || 0),
      missions: nextMissions,
      missionsCompletedAt: allCompleted ? Date.now() : null,
    });
  };

  const handleClaimInbox = (msg: (typeof INBOX_MESSAGES)[number]) => {
    if (profile.claimedInboxIds.includes(msg.id)) return;
    soundManager.playSix();
    onUpdateProfile({
      ...profile,
      coins: profile.coins + msg.coins,
      diamonds: profile.diamonds + msg.diamonds,
      claimedInboxIds: [...profile.claimedInboxIds, msg.id],
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-md max-h-[88vh] flex flex-col bg-gradient-to-b from-[#164a9c] to-[#0a275c] border-[3px] border-[#FFD200] rounded-3xl p-5 shadow-2xl text-white">
        <div className="flex items-center justify-between pb-3 border-b border-white/15 shrink-0">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-slate-950/50 border border-white/15 text-[#FFD200]">
              {kind === 'missions' && <Target className="w-5 h-5" />}
              {kind === 'inbox' && <Mail className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-base font-black">
                {kind === 'missions' && 'ماموریت‌ها و رویدادهای ویژه'}
                {kind === 'inbox' && 'صندوق پیام‌ها'}
              </h2>
              <p className="text-[11px] text-sky-200">
                {kind === 'missions' && '۱۲ چالش سخت مقابل ربات • شارژ سر ۷ روز پس از تکمیل کامل'}
                {kind === 'inbox' && 'هدایا و اعلان‌های بازی'}
              </p>
            </div>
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

        {kind === 'missions' && (
          isLocked ? (
            <div className="mt-3 p-3 rounded-2xl bg-amber-950/60 border border-[#FFD200]/60 flex flex-col gap-1.5 shrink-0">
              <div className="flex items-center justify-between text-xs font-black text-[#FFD200]">
                <span className="flex items-center gap-1.5">
                  <Lock className="w-4 h-4" />
                  همه ۱۲ مأموریت کامل شد (قفل هفتگی)
                </span>
                <span className="font-mono">{formatSevenDayCountdown(remainingResetMs)}</span>
              </div>
              <p className="text-[11px] text-amber-100/90">
                مأموریت‌ها پس از تکمیل کامل، تا ۷ روز قفل می‌مانند و سپس دوباره شارژ می‌شوند.
              </p>
            </div>
          ) : (
            <div className="mt-3 px-3 py-2 rounded-xl bg-slate-950/60 border border-[#FFD200]/35 flex items-center justify-between text-[11px] shrink-0">
              <span className="flex items-center gap-1.5 text-sky-200 font-bold">
                <Clock className="w-3.5 h-3.5 text-[#FFD200]" />
                با تکمیل همه، سر ۷ روز شارژ می‌شود:
              </span>
              <span className="font-mono font-black text-[#FFD200]">
                {toPersianDigits(claimedCount)} / {toPersianDigits(profile.missions.length)}
              </span>
            </div>
          )
        )}

        <div className="mt-3 space-y-2.5 overflow-y-auto pr-1 flex-1">
          {kind === 'missions' &&
            profile.missions.map((m) => {
              const ready = !isLocked && m.progress >= m.target && !m.claimed;
              const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
              const hasDiamonds = Boolean(m.rewardDiamonds && m.rewardDiamonds > 0);
              return (
                <div
                  key={m.id}
                  className={`p-3 rounded-2xl border space-y-2 transition-opacity ${
                    isLocked
                      ? 'bg-slate-950/40 border-white/10 opacity-70'
                      : ready
                      ? 'bg-emerald-950/50 border-emerald-400/60'
                      : 'bg-slate-950/50 border-white/15'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-white leading-snug">{m.title}</span>
                    <span className="text-[11px] font-mono font-bold text-[#FFD200] shrink-0">
                      {toPersianDigits(m.progress)} / {toPersianDigits(m.target)}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#FFD200] to-emerald-400 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between pt-0.5">
                    <div className="flex items-center gap-2 text-[11px] font-bold text-sky-200">
                      <span className="flex items-center gap-1">
                        <Coins className="w-3.5 h-3.5 text-[#FFD200]" />
                        {toPersianDigits(m.rewardCoins)} سکه
                      </span>
                      {hasDiamonds && (
                        <span className="flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-sky-500/20 border border-sky-400/40 text-sky-200">
                          <Gem className="w-3.5 h-3.5 text-sky-300" />
                          {toPersianDigits(m.rewardDiamonds!)} الماس
                        </span>
                      )}
                    </div>
                    {isLocked ? (
                      <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5" />
                        قفل تا ۷ روز
                      </span>
                    ) : m.claimed ? (
                      <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        دریافت شد
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!ready}
                        onClick={() => handleClaimMission(m.id)}
                        className="px-3 py-1 rounded-lg bg-[#FFD200] text-slate-950 font-black text-[11px] disabled:opacity-40 cursor-pointer"
                      >
                        دریافت
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

          {kind === 'inbox' &&
            INBOX_MESSAGES.map((msg) => {
              const claimed = profile.claimedInboxIds.includes(msg.id);
              return (
                <div
                  key={msg.id}
                  className="p-3.5 rounded-2xl bg-slate-950/50 border border-white/15 space-y-2"
                >
                  <div className="text-xs font-black text-[#FFD200]">{msg.title}</div>
                  <p className="text-[11px] text-sky-100 leading-relaxed">{msg.body}</p>
                  <div className="flex justify-end">
                    {claimed ? (
                      <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        دریافت شد
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleClaimInbox(msg)}
                        className="px-3.5 py-1.5 rounded-xl bg-[#FFD200] text-slate-950 font-black text-xs cursor-pointer"
                      >
                        دریافت هدیه
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
};
