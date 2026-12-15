import { MissionItem, PlayerProfile } from '../types/game';

export const PROFILE_STORAGE_KEY = 'mench_pro_player_profile_v3';

export const SPIN_COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24 hours (daily spin)
export const MISSION_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // 7 days lock after completing all 12 missions

export function createHardMissions(): MissionItem[] {
  return [
    {
      id: 'm_cap_5',
      title: 'مرحله ۱: زدن ۵ مهره حریف (مقابل ربات)',
      target: 5,
      progress: 0,
      rewardCoins: 300,
      rewardDiamonds: 0,
      claimed: false,
    },
    {
      id: 'm_six_10',
      title: 'مرحله ۲: آوردن ۱۰ بار عدد ۶ (مقابل ربات)',
      target: 10,
      progress: 0,
      rewardCoins: 350,
      rewardDiamonds: 0,
      claimed: false,
    },
    {
      id: 'm_goal_4',
      title: 'مرحله ۳: رساندن ۴ مهره به خانه مقصد (مقابل ربات)',
      target: 4,
      progress: 0,
      rewardCoins: 400,
      rewardDiamonds: 0,
      claimed: false,
    },
    {
      id: 'm_win_2',
      title: 'مرحله ۴: پیروزی در ۲ دست منچ مقابل ربات',
      target: 2,
      progress: 0,
      rewardCoins: 450,
      rewardDiamonds: 0,
      claimed: false,
    },
    {
      id: 'm_cap_15',
      title: 'مرحله ۵: زدن ۱۵ مهره حریف (مقابل ربات)',
      target: 15,
      progress: 0,
      rewardCoins: 500,
      rewardDiamonds: 4,
      claimed: false,
    },
    {
      id: 'm_sl_win_2',
      title: 'مرحله ۶: پیروزی در ۲ بازی مار و پله مقابل ربات',
      target: 2,
      progress: 0,
      rewardCoins: 550,
      rewardDiamonds: 0,
      claimed: false,
    },
    {
      id: 'm_six_25',
      title: 'مرحله ۷: آوردن ۲۵ بار عدد ۶ (مقابل ربات)',
      target: 25,
      progress: 0,
      rewardCoins: 600,
      rewardDiamonds: 0,
      claimed: false,
    },
    {
      id: 'm_goal_12',
      title: 'مرحله ۸: رساندن ۱۲ مهره به خانه مقصد (مقابل ربات)',
      target: 12,
      progress: 0,
      rewardCoins: 700,
      rewardDiamonds: 6,
      claimed: false,
    },
    {
      id: 'm_win_5',
      title: 'مرحله ۹: پیروزی در ۵ دست منچ مقابل ربات',
      target: 5,
      progress: 0,
      rewardCoins: 800,
      rewardDiamonds: 0,
      claimed: false,
    },
    {
      id: 'm_cap_30',
      title: 'مرحله ۱۰: شکارچی حرفه‌ای — زدن ۳۰ مهره حریف',
      target: 30,
      progress: 0,
      rewardCoins: 900,
      rewardDiamonds: 10,
      claimed: false,
    },
    {
      id: 'm_sl_win_5',
      title: 'مرحله ۱۱: قهرمان مار و پله — ۵ برد مقابل ربات',
      target: 5,
      progress: 0,
      rewardCoins: 1000,
      rewardDiamonds: 0,
      claimed: false,
    },
    {
      id: 'm_win_10',
      title: 'مرحله ۱۲ (استاد بزرگ): ۱۰ پیروزی مقابل ربات',
      target: 10,
      progress: 0,
      rewardCoins: 1200,
      rewardDiamonds: 15,
      claimed: false,
    },
  ];
}

export const DEFAULT_PROFILE: PlayerProfile = {
  playerName: 'بازیکن ۱',
  level: 1,
  xp: 20,
  coins: 1500,
  diamonds: 15,
  selectedPinStyle: 'pin',
  ownedPinStyles: ['pin'],
  selectedBoardTheme: 'classic',
  ownedBoardThemes: ['classic'],
  lastSpinAt: 0,
  missionsCompletedAt: null,
  claimedInboxIds: [],
  missions: createHardMissions(),
};

/**
 * 7-day completion-based mission cycle:
 * - While fewer than 12 missions are completed & claimed, missions stay open (never lock/reset early).
 * - As soon as all 12 missions are completed & claimed, missionsCompletedAt is recorded and
 *   the mission board locks for 7 days.
 * - After 7 full days from completion, all 12 missions recharge automatically.
 */
export function syncMissionReset(profile: PlayerProfile): PlayerProfile {
  const now = Date.now();
  const template = createHardMissions();
  const existingMap = new Map(
    (Array.isArray(profile.missions) ? profile.missions : []).map((m) => [m.id, m])
  );

  // Check if already in 7-day post-completion lock
  if (profile.missionsCompletedAt !== null && profile.missionsCompletedAt !== undefined) {
    if (now - profile.missionsCompletedAt >= MISSION_COOLDOWN_MS) {
      return {
        ...profile,
        missionsCompletedAt: null,
        missions: template,
      };
    }
    return profile;
  }

  // Normalize mission definitions (updated rewards/titles) while keeping saved progress & claimed flags
  let changed = !Array.isArray(profile.missions) || profile.missions.length !== template.length;
  const normalizedMissions = template.map((base) => {
    const prev = existingMap.get(base.id);
    if (!prev) {
      changed = true;
      return base;
    }
    const clampedProgress = Math.min(base.target, Math.max(0, prev.progress || 0));
    const claimed = Boolean(prev.claimed) && clampedProgress >= base.target;
    if (
      prev.title !== base.title ||
      prev.target !== base.target ||
      prev.rewardCoins !== base.rewardCoins ||
      (prev.rewardDiamonds || 0) !== (base.rewardDiamonds || 0) ||
      prev.progress !== clampedProgress ||
      prev.claimed !== claimed
    ) {
      changed = true;
    }
    return {
      ...base,
      progress: clampedProgress,
      claimed,
    };
  });

  const allCompleted = normalizedMissions.every((m) => m.claimed);
  if (allCompleted) {
    return {
      ...profile,
      missions: normalizedMissions,
      missionsCompletedAt: now,
    };
  }

  if (changed) {
    return {
      ...profile,
      missions: normalizedMissions,
      missionsCompletedAt: null,
    };
  }

  return profile;
}

export function loadPlayerProfile(): PlayerProfile {
  try {
    const raw =
      localStorage.getItem(PROFILE_STORAGE_KEY) ||
      localStorage.getItem('mench_pro_player_profile_v2') ||
      localStorage.getItem('mench_pro_player_profile_v1');
    if (!raw) {
      return { ...DEFAULT_PROFILE, missionsCompletedAt: null };
    }
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    const merged: PlayerProfile = {
      ...DEFAULT_PROFILE,
      ...parsed,
      missionsCompletedAt:
        typeof parsed.missionsCompletedAt === 'number' ? parsed.missionsCompletedAt : null,
      missions:
        Array.isArray(parsed.missions) && parsed.missions.length >= 10
          ? parsed.missions
          : createHardMissions(),
      ownedPinStyles:
        Array.isArray(parsed.ownedPinStyles) && parsed.ownedPinStyles.length > 0
          ? parsed.ownedPinStyles
          : ['pin'],
      ownedBoardThemes:
        Array.isArray(parsed.ownedBoardThemes) && parsed.ownedBoardThemes.length > 0
          ? parsed.ownedBoardThemes
          : ['classic'],
      claimedInboxIds: Array.isArray(parsed.claimedInboxIds) ? parsed.claimedInboxIds : [],
    };
    return syncMissionReset(merged);
  } catch {
    return { ...DEFAULT_PROFILE, missionsCompletedAt: null };
  }
}

export function savePlayerProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

export function addXpToProfile(profile: PlayerProfile, xpGain: number): PlayerProfile {
  let xp = profile.xp + xpGain;
  let level = profile.level;
  while (xp >= level * 100) {
    xp -= level * 100;
    level += 1;
  }
  return { ...profile, xp, level };
}

export function incrementMissions(
  profile: PlayerProfile,
  missionIds: string[],
  amount = 1
): PlayerProfile {
  const synced = syncMissionReset(profile);
  // Locked during the 7-day cooldown after completing all 12 missions
  if (synced.missionsCompletedAt !== null) {
    return synced;
  }
  const idSet = new Set(missionIds);
  return {
    ...synced,
    missions: synced.missions.map((m) =>
      idSet.has(m.id)
        ? { ...m, progress: Math.min(m.target, m.progress + amount) }
        : m
    ),
  };
}
