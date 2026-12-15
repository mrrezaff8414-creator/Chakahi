import React, { useState, useEffect, useCallback } from 'react';
import {
  Volume2,
  VolumeX,
  Music,
  Menu,
  X,
  HelpCircle,
  Home,
} from 'lucide-react';
import {
  AIDifficulty,
  GameMode,
  GameSettings,
  OverallStats,
  Player,
  PlayerColor,
  PlayerProfile,
  TurnPhase,
} from './types/game';
import {
  GridCoord,
  checkCapture,
  getMovablePieceIds,
  getPieceCoord,
} from './utils/boardLogic';
import {
  GOAL_STEP_6P,
  checkCapture6P,
  getMovablePieceIds6P,
  getPieceCoord6P,
} from './utils/boardLogic6P';
import { chooseBestPieceForAI } from './utils/ai';
import { soundManager } from './utils/audio';
import {
  addXpToProfile,
  incrementMissions,
  loadPlayerProfile,
  savePlayerProfile,
  syncMissionReset,
} from './utils/playerProfile';

import { Board } from './components/Board';
import { Board6P } from './components/Board6P';
import { PlayerCornerWidget } from './components/PlayerCornerWidget';
import { VictoryModal } from './components/VictoryModal';
import { RulesModal } from './components/RulesModal';
import { SettingsModal } from './components/SettingsModal';
import { StatsModal } from './components/StatsModal';
import { MainMenu } from './components/MainMenu';
import { SnakesLobby } from './components/snakes/SnakesLobby';
import { SnakesLaddersGame } from './components/snakes/SnakesLaddersGame';
import { SnakesMatchConfig } from './components/snakes/SnakesModeModal';
import { OnlineGameType } from './types/online';
import { useOnlineRoom } from './utils/onlineClient';
import { OnlineRoomModal } from './components/lobby/OnlineRoomModal';
import { OnlineLudoGame } from './components/online/OnlineLudoGame';
import { OnlineSnakesGame } from './components/online/OnlineSnakesGame';

const STATS_STORAGE_KEY = 'mench_pro_overall_stats';
const SETTINGS_STORAGE_KEY = 'mench_pro_settings';

export interface PlayerConfigOption {
  color: PlayerColor;
  name: string;
  isAI: boolean;
  team?: 1 | 2;
  difficulty?: AIDifficulty;
}

export const buildPlayers = (configs: PlayerConfigOption[]): Player[] => {
  return configs.map((cfg) => ({
    id: `p-${cfg.color}-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    name: cfg.name,
    color: cfg.color,
    isAI: cfg.isAI,
    team: cfg.team,
    difficulty: cfg.difficulty || 'medium',
    pieces: [
      { id: 0, color: cfg.color, step: -1, isFinished: false },
      { id: 1, color: cfg.color, step: -1, isFinished: false },
      { id: 2, color: cfg.color, step: -1, isFinished: false },
      { id: 3, color: cfg.color, step: -1, isFinished: false },
    ],
    stats: { captures: 0, rolledSixes: 0, totalMoves: 0 },
  }));
};

// Mode generators honoring exact bot names ("bot1", "bot2", "bot3")
export const createPlayersForMode = (
  mode: GameMode,
  aiDifficulty: AIDifficulty = 'medium'
): Player[] => {
  switch (mode) {
    case 'vs_bot_4p':
    case 'online_4p':
      return buildPlayers([
        { color: 'red', name: 'شما', isAI: false },
        { color: 'green', name: 'bot1', isAI: true, difficulty: aiDifficulty },
        { color: 'yellow', name: 'bot2', isAI: true, difficulty: aiDifficulty },
        { color: 'blue', name: 'bot3', isAI: true, difficulty: aiDifficulty },
      ]);
    case 'vs_bot_2p':
    case 'online_2p':
      return buildPlayers([
        { color: 'red', name: 'شما', isAI: false },
        { color: 'yellow', name: 'bot1', isAI: true, difficulty: aiDifficulty },
      ]);
    case 'friends_2p':
      return buildPlayers([
        { color: 'red', name: 'Player 1', isAI: false },
        { color: 'yellow', name: 'Player 2', isAI: false },
      ]);
    case 'friends_4p':
      return buildPlayers([
        { color: 'red', name: 'Player 1', isAI: false },
        { color: 'green', name: 'Player 2', isAI: false },
        { color: 'yellow', name: 'Player 3', isAI: false },
        { color: 'blue', name: 'Player 4', isAI: false },
      ]);
    case 'friends_6p':
      return buildPlayers([
        { color: 'blue', name: 'Player 1', isAI: false },
        { color: 'yellow', name: 'Player 2', isAI: false },
        { color: 'purple', name: 'Player 3', isAI: false },
        { color: 'red', name: 'Player 4', isAI: false },
        { color: 'green', name: 'Player 5', isAI: false },
        { color: 'orange', name: 'Player 6', isAI: false },
      ]);
    case 'team_2v2':
      return buildPlayers([
        { color: 'red', name: 'یار ۱ (قرمز)', isAI: false, team: 1 },
        { color: 'green', name: 'حریف ۱ (سبز)', isAI: false, team: 2 },
        { color: 'yellow', name: 'یار ۲ (زرد)', isAI: false, team: 1 },
        { color: 'blue', name: 'حریف ۲ (آبی)', isAI: false, team: 2 },
      ]);
    case 'team_3v3':
      return buildPlayers([
        { color: 'blue', name: 'تیم ۱ (آبی)', isAI: false, team: 1 },
        { color: 'yellow', name: 'تیم ۲ (زرد)', isAI: false, team: 2 },
        { color: 'purple', name: 'تیم ۱ (بنفش)', isAI: false, team: 1 },
        { color: 'red', name: 'تیم ۲ (قرمز)', isAI: false, team: 2 },
        { color: 'green', name: 'تیم ۱ (سبز)', isAI: false, team: 1 },
        { color: 'orange', name: 'تیم ۲ (نارنجی)', isAI: false, team: 2 },
      ]);
    default:
      return buildPlayers([
        { color: 'red', name: 'شما', isAI: false },
        { color: 'green', name: 'bot1', isAI: true, difficulty: aiDifficulty },
        { color: 'yellow', name: 'bot2', isAI: true, difficulty: aiDifficulty },
        { color: 'blue', name: 'bot3', isAI: true, difficulty: aiDifficulty },
      ]);
  }
};

export default function App() {
  const [activeSection, setActiveSection] = useState<'ludo' | 'snakes'>('ludo');
  const [currentScreen, setCurrentScreen] = useState<'menu' | 'game'>('menu');
  const [snakesMatchConfig, setSnakesMatchConfig] = useState<SnakesMatchConfig>({
    mode: 'vs_bot_4p',
    playerCount: 4,
    withBots: true,
    aiDifficulty: 'medium',
    entryFee: 0,
    rewardCoins: 250,
  });
  const [gameMode, setGameMode] = useState<GameMode>('vs_bot_4p');
  const [isQuickMatch, setIsQuickMatch] = useState<boolean>(false);
  const [matchAiDifficulty, setMatchAiDifficulty] = useState<AIDifficulty>('medium');
  const [matchRewardCoins, setMatchRewardCoins] = useState<number>(150);
  const [players, setPlayers] = useState<Player[]>(() => createPlayersForMode('vs_bot_4p'));
  const [currentTurnIndex, setCurrentTurnIndex] = useState<number>(0);
  const [turnPhase, setTurnPhase] = useState<TurnPhase>('ROLL_DICE');
  const [diceValue, setDiceValue] = useState<number>(1);
  const [isRolling, setIsRolling] = useState<boolean>(false);
  const [movablePieceIds, setMovablePieceIds] = useState<number[]>([]);
  const [consecutiveSixes, setConsecutiveSixes] = useState<number>(0);
  const [matchStartTime, setMatchStartTime] = useState<number>(Date.now());

  // Animation
  const [movingPieceId, setMovingPieceId] = useState<number | null>(null);
  const [movingStepPosition, setMovingStepPosition] = useState<GridCoord | null>(null);

  // Modals & Menu Drawer
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isStatsOpen, setIsStatsOpen] = useState(false);
  const [winner, setWinner] = useState<Player | null>(null);
  const [tripleSixToast, setTripleSixToast] = useState(false);

  // Player Profile / Wallet / Missions / Inventory
  const [profile, setProfile] = useState<PlayerProfile>(() => loadPlayerProfile());

  // Real-time Cross-Device Online Multiplayer
  const online = useOnlineRoom();
  const [onlineModal, setOnlineModal] = useState<{
    isOpen: boolean;
    tab: 'create' | 'join';
    gameType: OnlineGameType;
    joinCode: string;
  }>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const code = (params.get('room') || '').replace(/[^0-9]/g, '').slice(0, 6);
      if (code.length >= 4) {
        return { isOpen: true, tab: 'join', gameType: 'ludo', joinCode: code };
      }
    } catch {}
    return { isOpen: false, tab: 'create', gameType: 'ludo', joinCode: '' };
  });

  const openOnlineRooms = useCallback(
    (tab: 'create' | 'join', gameType: OnlineGameType = 'ludo') => {
      online.clearError();
      setOnlineModal({ isOpen: true, tab, gameType, joinCode: '' });
    },
    [online]
  );

  // Strip ?room= query param once parsed so refreshing later won't trap user in modal
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('room')) {
        url.searchParams.delete('room');
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      }
    } catch {}
  }, []);

  // Settings
  const [settings, setSettings] = useState<GameSettings>(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          soundEnabled: parsed.soundEnabled ?? true,
          musicEnabled: parsed.musicEnabled ?? true,
          animationSpeed: parsed.animationSpeed ?? 'normal',
          autoRollAI: parsed.autoRollAI ?? true,
          autoMoveSinglePiece: parsed.autoMoveSinglePiece ?? true,
        };
      }
    } catch {}
    return {
      soundEnabled: true,
      musicEnabled: true,
      animationSpeed: 'normal',
      autoRollAI: true,
      autoMoveSinglePiece: true,
    };
  });

  // Overall Stats
  const [stats, setStats] = useState<OverallStats>(() => {
    try {
      const saved = localStorage.getItem(STATS_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      gamesPlayed: 0,
      totalCaptures: 0,
      totalSixes: 0,
      winsByColor: { red: 0, green: 0, yellow: 0, blue: 0, purple: 0, orange: 0 },
      history: [],
    };
  });

  useEffect(() => {
    savePlayerProfile(profile);
  }, [profile]);

  // Periodically check 48h mission reset while app stays open
  useEffect(() => {
    const interval = setInterval(() => {
      setProfile((prev) => syncMissionReset(prev));
    }, 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const isInActiveMatch = Boolean(
    (online.room && (online.room.status === 'playing' || online.room.status === 'finished')) ||
      currentScreen === 'game'
  );
  const [inMatchMusicOn, setInMatchMusicOn] = useState(false);

  // Automatically turn music OFF whenever entering any active game match
  useEffect(() => {
    setInMatchMusicOn(false);
  }, [isInActiveMatch]);

  const effectiveMusicEnabled = isInActiveMatch
    ? inMatchMusicOn
    : settings.musicEnabled;

  useEffect(() => {
    soundManager.setSoundEnabled(settings.soundEnabled);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {}
  }, [settings]);

  useEffect(() => {
    soundManager.setMusicEnabled(effectiveMusicEnabled);
  }, [effectiveMusicEnabled]);

  // Unlock browser AudioContext & start upbeat music on first user interaction
  useEffect(() => {
    const handleUnlock = () => {
      soundManager.unlockAndSyncMusic();
    };
    window.addEventListener('pointerdown', handleUnlock, { passive: true });
    window.addEventListener('keydown', handleUnlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleUnlock);
      window.removeEventListener('keydown', handleUnlock);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
    } catch {}
  }, [stats]);

  const activePlayer = players[currentTurnIndex] || players[0];
  const is6PlayerMode = gameMode === 'friends_6p' || gameMode === 'team_3v3';

  // Helper coordinate locator
  const getCoord = useCallback(
    (color: PlayerColor, step: number, pieceId: number): GridCoord => {
      if (is6PlayerMode) {
        return getPieceCoord6P(color, step, pieceId);
      }
      return getPieceCoord(color, step, pieceId);
    },
    [is6PlayerMode]
  );

  // Start a new match with specified mode
  const handleStartMode = (
    mode: GameMode,
    options?: { entryFee?: number; aiDifficulty?: AIDifficulty; isQuick?: boolean }
  ) => {
    const diff = options?.aiDifficulty || 'medium';
    const fee = options?.entryFee || 0;
    const quick = Boolean(options?.isQuick);

    if (fee > 0) {
      setProfile((prev) => ({
        ...prev,
        coins: Math.max(0, prev.coins - fee),
      }));
    }

    const reward =
      mode === 'online_4p'
        ? 1000
        : mode === 'online_2p'
        ? 200
        : mode === 'vs_bot_4p'
        ? 250
        : mode === 'vs_bot_2p'
        ? 150
        : 0;

    setGameMode(mode);
    setIsQuickMatch(quick);
    setMatchAiDifficulty(diff);
    setMatchRewardCoins(reward);
    const newPlayers = createPlayersForMode(mode, diff);
    setPlayers(newPlayers);
    setCurrentTurnIndex(0);
    setDiceValue(1);
    setIsRolling(false);
    setTurnPhase('ROLL_DICE');
    setMovablePieceIds([]);
    setConsecutiveSixes(0);
    setWinner(null);
    setMovingPieceId(null);
    setMovingStepPosition(null);
    setMatchStartTime(Date.now());
    setIsMenuOpen(false);
    setCurrentScreen('game');
  };

  // Restart current match
  const handleRestart = () => {
    soundManager.playClick();
    handleStartMode(gameMode, { aiDifficulty: matchAiDifficulty, isQuick: isQuickMatch });
  };

  // Advance turn to next eligible player
  const advanceTurn = useCallback(
    (currentIdx: number, currentPlayers: Player[]) => {
      setMovablePieceIds([]);
      setConsecutiveSixes(0);
      setMovingPieceId(null);
      setMovingStepPosition(null);

      const goalStep = is6PlayerMode ? GOAL_STEP_6P : 56;
      let nextIdx = (currentIdx + 1) % currentPlayers.length;
      let loopCount = 0;

      while (
        loopCount < currentPlayers.length &&
        currentPlayers[nextIdx].pieces.every((p) => p.isFinished || p.step === goalStep)
      ) {
        nextIdx = (nextIdx + 1) % currentPlayers.length;
        loopCount++;
      }

      setCurrentTurnIndex(nextIdx);
      setTurnPhase('ROLL_DICE');
    },
    [is6PlayerMode]
  );

  // Roll Dice
  const handleRollDice = useCallback(() => {
    if (turnPhase !== 'ROLL_DICE' || isRolling || !activePlayer) return;

    soundManager.playDiceRoll();
    setIsRolling(true);
    setTurnPhase('ROLLING');

    let count = 0;
    const interval = setInterval(() => {
      setDiceValue(Math.floor(Math.random() * 6) + 1);
      count++;
      if (count > 6) {
        clearInterval(interval);
        const finalRoll = Math.floor(Math.random() * 6) + 1;
        setDiceValue(finalRoll);
        setIsRolling(false);

        const nextSixes = finalRoll === 6 ? consecutiveSixes + 1 : 0;
        setConsecutiveSixes(nextSixes);

        if (nextSixes >= 3) {
          soundManager.playTripleSixForfeit();
          setTripleSixToast(true);
          setTimeout(() => setTripleSixToast(false), 1800);
          setTimeout(() => {
            advanceTurn(currentTurnIndex, players);
          }, 950);
          return;
        }

        if (finalRoll === 6) {
          soundManager.playSix();
          setStats((prev) => ({ ...prev, totalSixes: prev.totalSixes + 1 }));
          const botMatch = players.some((p) => p.isAI);
          if (botMatch && !activePlayer.isAI) {
            setProfile((prev) => incrementMissions(prev, ['m_six_10', 'm_six_25'], 1));
          }
        }

        const movables = is6PlayerMode
          ? getMovablePieceIds6P(activePlayer, finalRoll)
          : getMovablePieceIds(activePlayer, finalRoll);
        setMovablePieceIds(movables);

        if (movables.length === 0) {
          setTimeout(() => {
            advanceTurn(currentTurnIndex, players);
          }, 900);
        } else {
          setTurnPhase('SELECT_PIECE');
        }
      }
    }, 75);
  }, [turnPhase, isRolling, activePlayer, consecutiveSixes, currentTurnIndex, players, advanceTurn, is6PlayerMode]);

  // Execute Piece Movement: On rolling 6 from base (-1), spawns directly at doorway (step 0)
  const handleSelectPiece = useCallback(
    async (pieceId: number) => {
      if (turnPhase !== 'SELECT_PIECE' || !activePlayer || diceValue === null) return;
      if (!movablePieceIds.includes(pieceId)) return;

      const piece = activePlayer.pieces.find((p) => p.id === pieceId);
      if (!piece) return;

      setTurnPhase('MOVING');
      setMovablePieceIds([]);
      setMovingPieceId(pieceId);

      const isExitingBase = piece.step === -1;
      const startStep = isExitingBase ? -1 : piece.step;
      const targetStep = isExitingBase ? 0 : piece.step + diceValue;

      const hopDelay = settings.animationSpeed === 'fast' ? 120 : 210;

      if (isExitingBase) {
        soundManager.playSafe();
        setMovingStepPosition(getCoord(activePlayer.color, 0, pieceId));
        await new Promise((resolve) => setTimeout(resolve, hopDelay + 70));
      } else {
        for (let s = startStep + 1; s <= targetStep; s++) {
          soundManager.playPieceStep();
          setMovingStepPosition(getCoord(activePlayer.color, s, pieceId));
          await new Promise((resolve) => setTimeout(resolve, hopDelay));
        }
      }

      // Check capture respecting teams
      const captureResult = is6PlayerMode
        ? checkCapture6P(activePlayer, targetStep, players)
        : checkCapture(activePlayer, targetStep, players);

      const goalStep = is6PlayerMode ? GOAL_STEP_6P : 56;

      if (captureResult) {
        soundManager.playCapture();
      } else if (targetStep === goalStep) {
        soundManager.playGoal();
      }

      let matchEnded = false;
      let finalWinner: Player | null = null;

      const updatedPlayers = players.map((p) => {
        if (p.id === activePlayer.id) {
          const updatedPieces = p.pieces.map((pc) => {
            if (pc.id === pieceId) {
              return {
                ...pc,
                step: targetStep,
                isFinished: targetStep === goalStep,
              };
            }
            return pc;
          });

          return {
            ...p,
            pieces: updatedPieces,
            stats: {
              ...p.stats,
              captures: p.stats.captures + (captureResult ? 1 : 0),
              totalMoves: p.stats.totalMoves + 1,
            },
          };
        }

        if (captureResult && p.id === captureResult.capturedPlayer.id) {
          const updatedPieces = p.pieces.map((pc) => {
            if (pc.id === captureResult.capturedPiece.id) {
              return { ...pc, step: -1, isFinished: false };
            }
            return pc;
          });
          return { ...p, pieces: updatedPieces };
        }

        return p;
      });

      // Win Condition check
      if (activePlayer.team) {
        const teamPlayers = updatedPlayers.filter((p) => p.team === activePlayer.team);
        const allTeamFinished = teamPlayers.every((tp) =>
          tp.pieces.every((pc) => pc.isFinished || pc.step === goalStep)
        );
        if (allTeamFinished) {
          matchEnded = true;
          finalWinner = activePlayer;
        }
      } else {
        const currentPlayerUpdated = updatedPlayers.find((p) => p.id === activePlayer.id);
        const isNowWinner = isQuickMatch
          ? currentPlayerUpdated?.pieces.some((pc) => pc.isFinished || pc.step === goalStep)
          : currentPlayerUpdated?.pieces.every((pc) => pc.isFinished || pc.step === goalStep);
        if (isNowWinner) {
          matchEnded = true;
          finalWinner = currentPlayerUpdated || activePlayer;
        }
      }

      setPlayers(updatedPlayers);
      setMovingPieceId(null);
      setMovingStepPosition(null);

      const botMatch = updatedPlayers.some((p) => p.isAI);

      if (targetStep === goalStep && botMatch && !activePlayer.isAI) {
        setProfile((prev) => incrementMissions(prev, ['m_goal_4', 'm_goal_12'], 1));
      }

      if (captureResult) {
        setStats((prev) => ({
          ...prev,
          totalCaptures: prev.totalCaptures + 1,
        }));
        if (botMatch && !activePlayer.isAI) {
          setProfile((prev) =>
            incrementMissions(prev, ['m_cap_5', 'm_cap_15', 'm_cap_30'], 1)
          );
        }
      }

      if (matchEnded && finalWinner) {
        setWinner(finalWinner);
        const totalCaptures = updatedPlayers.reduce((sum, p) => sum + p.stats.captures, 0);
        const durationSeconds = Math.round((Date.now() - matchStartTime) / 1000);
        setStats((prev) => ({
          ...prev,
          gamesPlayed: prev.gamesPlayed + 1,
          winsByColor: {
            ...prev.winsByColor,
            [finalWinner!.color]: (prev.winsByColor[finalWinner!.color] || 0) + 1,
          },
          history: [
            {
              id: `match-${Date.now()}`,
              date: new Date().toLocaleDateString('fa-IR'),
              winnerName: finalWinner!.name,
              winnerColor: finalWinner!.color,
              playerCount: updatedPlayers.length,
              mode: gameMode,
              totalCaptures,
              durationSeconds,
            },
            ...prev.history,
          ].slice(0, 20),
        }));

        // Rewards, XP, and mission completion are granted ONLY when playing vs bots
        if (botMatch && !finalWinner.isAI) {
          setProfile((prev) => {
            const withMission = incrementMissions(
              prev,
              ['m_win_2', 'm_win_5', 'm_win_10'],
              1
            );
            const withXp = addXpToProfile(withMission, 50);
            return {
              ...withXp,
              coins: withXp.coins + matchRewardCoins,
            };
          });
        }
        return;
      }

      if (diceValue === 6) {
        setTurnPhase('ROLL_DICE');
      } else {
        advanceTurn(currentTurnIndex, updatedPlayers);
      }
    },
    [
      turnPhase,
      activePlayer,
      diceValue,
      movablePieceIds,
      settings.animationSpeed,
      getCoord,
      is6PlayerMode,
      players,
      advanceTurn,
      currentTurnIndex,
      matchStartTime,
      gameMode,
      isQuickMatch,
      matchRewardCoins,
    ]
  );

  // AI Turn Auto-handling
  useEffect(() => {
    if (!activePlayer || winner || currentScreen !== 'game') return;

    if (activePlayer.isAI) {
      if (turnPhase === 'ROLL_DICE' && !isRolling) {
        if (!settings.autoRollAI) return;
        const timer = setTimeout(() => {
          handleRollDice();
        }, 750);
        return () => clearTimeout(timer);
      }

      if (turnPhase === 'SELECT_PIECE' && diceValue !== null && movablePieceIds.length > 0) {
        const timer = setTimeout(() => {
          const chosenPieceId = chooseBestPieceForAI(activePlayer, diceValue, players, is6PlayerMode);
          if (chosenPieceId !== null) {
            handleSelectPiece(chosenPieceId);
          }
        }, 700);
        return () => clearTimeout(timer);
      }
    } else {
      if (
        settings.autoMoveSinglePiece &&
        turnPhase === 'SELECT_PIECE' &&
        diceValue !== null &&
        movablePieceIds.length === 1
      ) {
        const timer = setTimeout(() => {
          handleSelectPiece(movablePieceIds[0]);
        }, 380);
        return () => clearTimeout(timer);
      }
    }
  }, [
    activePlayer,
    winner,
    currentScreen,
    turnPhase,
    isRolling,
    diceValue,
    movablePieceIds,
    handleRollDice,
    handleSelectPiece,
    players,
    settings.autoRollAI,
    settings.autoMoveSinglePiece,
  ]);

  // Corner Players Mapping for standard 4-corner board layout
  const playerBlue = players.find((p) => p.color === 'blue');
  const playerRed = players.find((p) => p.color === 'red');
  const playerGreen = players.find((p) => p.color === 'green');
  const playerYellow = players.find((p) => p.color === 'yellow');

  // Active Cross-Device Online Match overrides local lobby/game view on host & guest devices
  if (online.room && (online.room.status === 'playing' || online.room.status === 'finished')) {
    const handleLeaveOnlineMatch = () => {
      online.leaveRoom();
      setOnlineModal((m) => ({ ...m, isOpen: false }));
    };

    const activeRoomCode = online.room.code;

    if (online.room.gameType === 'snakes') {
      return (
        <OnlineSnakesGame
          room={online.room}
          clientId={online.clientId}
          wsStatus={online.wsStatus}
          soundEnabled={settings.soundEnabled}
          musicEnabled={effectiveMusicEnabled}
          onToggleSound={() =>
            setSettings((s) => ({ ...s, soundEnabled: !s.soundEnabled }))
          }
          onToggleMusic={() => setInMatchMusicOn((m) => !m)}
          onRollDice={() => online.rollDice(activeRoomCode)}
          onLeaveRoom={handleLeaveOnlineMatch}
        />
      );
    }

    return (
      <OnlineLudoGame
        room={online.room}
        clientId={online.clientId}
        wsStatus={online.wsStatus}
        soundEnabled={settings.soundEnabled}
        musicEnabled={effectiveMusicEnabled}
        animationSpeed={settings.animationSpeed}
        autoMoveSinglePiece={settings.autoMoveSinglePiece}
        pinStyle={profile.selectedPinStyle}
        boardTheme={profile.selectedBoardTheme}
        onToggleSound={() =>
          setSettings((s) => ({ ...s, soundEnabled: !s.soundEnabled }))
        }
        onToggleMusic={() => setInMatchMusicOn((m) => !m)}
        onRollDice={() => online.rollDice(activeRoomCode)}
        onSelectPiece={(pieceId) => online.selectPiece(activeRoomCode, pieceId)}
        onLeaveRoom={handleLeaveOnlineMatch}
      />
    );
  }

  const onlineRoomModalElement = (
    <OnlineRoomModal
      isOpen={onlineModal.isOpen || online.room?.status === 'waiting'}
      initialTab={onlineModal.tab}
      initialGameType={onlineModal.gameType}
      initialJoinCode={onlineModal.joinCode}
      defaultPlayerName={profile.playerName}
      clientId={online.clientId}
      wsStatus={online.wsStatus}
      room={online.room}
      error={online.error}
      onClearError={online.clearError}
      onCreateRoom={online.createRoom}
      onJoinRoom={online.joinRoom}
      onStartRoom={online.startRoom}
      onLeaveRoom={() => {
        online.leaveRoom();
      }}
      onClose={() => {
        online.clearError();
        setOnlineModal((m) => ({ ...m, isOpen: false }));
      }}
    />
  );

  // Snakes & Ladders Section (Lobby or Active Game)
  if (activeSection === 'snakes') {
    const handleStartSnakesMatch = (cfg: SnakesMatchConfig) => {
      if (cfg.entryFee > 0) {
        setProfile((prev) => ({
          ...prev,
          coins: Math.max(0, prev.coins - cfg.entryFee),
        }));
      }
      setSnakesMatchConfig(cfg);
      setCurrentScreen('game');
    };

    return (
      <>
        {currentScreen === 'menu' ? (
          <SnakesLobby
            profile={profile}
            musicEnabled={settings.musicEnabled}
            onToggleMusic={() =>
              setSettings((s) => ({ ...s, musicEnabled: !s.musicEnabled }))
            }
            onUpdateProfile={setProfile}
            onStartSnakesMatch={handleStartSnakesMatch}
            onSwitchToLudo={() => {
              setActiveSection('ludo');
              setCurrentScreen('menu');
            }}
            onOpenOnlineRooms={openOnlineRooms}
            onOpenSettings={() => setIsSettingsOpen(true)}
            onOpenStats={() => setIsStatsOpen(true)}
          />
        ) : (
          <SnakesLaddersGame
            config={snakesMatchConfig}
            soundEnabled={settings.soundEnabled}
            musicEnabled={effectiveMusicEnabled}
            onToggleSound={() =>
              setSettings((s) => ({ ...s, soundEnabled: !s.soundEnabled }))
            }
            onToggleMusic={() => setInMatchMusicOn((m) => !m)}
            onGoSnakesHome={() => setCurrentScreen('menu')}
            onSwitchToLudo={() => {
              setActiveSection('ludo');
              setCurrentScreen('menu');
            }}
            onMatchWin={(winnerName, winnerColor, winnerIsHuman, rewardCoins) => {
              setStats((prev) => ({
                ...prev,
                gamesPlayed: prev.gamesPlayed + 1,
                winsByColor: {
                  ...prev.winsByColor,
                  [winnerColor]: (prev.winsByColor[winnerColor] || 0) + 1,
                },
                history: [
                  {
                    id: `sl-match-${Date.now()}`,
                    date: new Date().toLocaleDateString('fa-IR'),
                    winnerName,
                    winnerColor,
                    playerCount: snakesMatchConfig.playerCount,
                    mode: `مار و پله (${snakesMatchConfig.mode})`,
                    totalCaptures: 0,
                    durationSeconds: 0,
                  },
                  ...prev.history,
                ].slice(0, 20),
              }));
              if (snakesMatchConfig.withBots && winnerIsHuman) {
                setProfile((prev) => {
                  const withMission = incrementMissions(
                    prev,
                    ['m_sl_win_2', 'm_sl_win_5'],
                    1
                  );
                  const withXp = addXpToProfile(withMission, 40);
                  return { ...withXp, coins: withXp.coins + rewardCoins };
                });
              }
            }}
          />
        )}

        <SettingsModal
          isOpen={isSettingsOpen}
          settings={settings}
          onUpdateSettings={setSettings}
          onClearStats={() =>
            setStats({
              gamesPlayed: 0,
              totalCaptures: 0,
              totalSixes: 0,
              winsByColor: { red: 0, green: 0, yellow: 0, blue: 0, purple: 0, orange: 0 },
              history: [],
            })
          }
          onClose={() => setIsSettingsOpen(false)}
        />
        <StatsModal
          isOpen={isStatsOpen}
          stats={stats}
          onClose={() => setIsStatsOpen(false)}
        />
        {onlineRoomModalElement}
      </>
    );
  }

  // Ludo Home Lobby
  if (currentScreen === 'menu') {
    return (
      <>
        <MainMenu
          profile={profile}
          musicEnabled={settings.musicEnabled}
          onToggleMusic={() =>
            setSettings((s) => ({ ...s, musicEnabled: !s.musicEnabled }))
          }
          onUpdateProfile={setProfile}
          onSelectMode={handleStartMode}
          onOpenSnakesSection={() => {
            setActiveSection('snakes');
            setCurrentScreen('menu');
          }}
          onOpenOnlineRooms={openOnlineRooms}
          onOpenRules={() => setIsRulesOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onOpenStats={() => setIsStatsOpen(true)}
        />
        <RulesModal isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} />
        <SettingsModal
          isOpen={isSettingsOpen}
          settings={settings}
          onUpdateSettings={setSettings}
          onClearStats={() =>
            setStats({
              gamesPlayed: 0,
              totalCaptures: 0,
              totalSixes: 0,
              winsByColor: { red: 0, green: 0, yellow: 0, blue: 0, purple: 0, orange: 0 },
              history: [],
            })
          }
          onClose={() => setIsSettingsOpen(false)}
        />
        <StatsModal
          isOpen={isStatsOpen}
          stats={stats}
          onClose={() => setIsStatsOpen(false)}
        />
        {onlineRoomModalElement}
      </>
    );
  }

  // Active Game Screen strictly matching reference screenshot
  // (NO floating turn text banner, NO restart button, NO win percentage bar)
  return (
    <div className="relative min-h-screen w-full ludo-screen-bg flex flex-col justify-between items-center py-2 px-1 overflow-x-hidden select-none">
      {/* Top Bar: Menu, Music & Sound */}
      <header className="w-full max-w-[540px] flex items-center justify-between px-1.5 pt-1 pb-1 z-40">
        <button
          onClick={() => setIsMenuOpen(true)}
          aria-label="منوی بازی"
          className="p-2 rounded-xl bg-slate-900/80 border border-yellow-400/40 text-yellow-300 hover:bg-slate-800 transition-colors shadow-lg active:scale-95 cursor-pointer"
          title="منوی بازی"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Music & Audio Toggles */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setInMatchMusicOn((m) => !m)}
            className={`p-2 rounded-xl bg-slate-900/80 border text-white hover:bg-slate-800 transition-colors shadow-lg active:scale-95 cursor-pointer ${
              effectiveMusicEnabled ? 'border-emerald-400/60' : 'border-white/20'
            }`}
            title={effectiveMusicEnabled ? 'قطع موسیقی' : 'پخش موسیقی'}
          >
            <Music className={`w-5 h-5 ${effectiveMusicEnabled ? 'text-emerald-400' : 'text-slate-400'}`} />
          </button>

          <button
            onClick={() =>
              setSettings((s) => ({ ...s, soundEnabled: !s.soundEnabled }))
            }
            className="p-2 rounded-xl bg-slate-900/80 border border-white/20 text-white hover:bg-slate-800 transition-colors shadow-lg active:scale-95 cursor-pointer"
            title={settings.soundEnabled ? 'قطع صدا' : 'وصل صدا'}
          >
            {settings.soundEnabled ? (
              <Volume2 className="w-5 h-5 text-emerald-400" />
            ) : (
              <VolumeX className="w-5 h-5 text-slate-400" />
            )}
          </button>
        </div>
      </header>

      {tripleSixToast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-1.5 rounded-full bg-rose-950/95 border-2 border-[#FFD200] text-[#FFD200] text-xs font-black shadow-xl animate-fadeIn">
          سه شیش متوالی قبول نیست! نوبت بعدی
        </div>
      )}

      {/* Main Playing Field */}
      <main dir="ltr" className="w-full max-w-[540px] flex flex-col items-center justify-center flex-1 my-auto">
        {is6PlayerMode ? (
          <div className="w-full relative px-0.5">
            <Board6P
              players={players}
              activePlayerColor={activePlayer.color}
              movablePieceIds={movablePieceIds}
              onPieceClick={handleSelectPiece}
              movingPieceId={movingPieceId}
              movingStepPosition={movingStepPosition}
              pinStyle={profile.selectedPinStyle}
              boardTheme={profile.selectedBoardTheme}
              diceValue={diceValue}
              isRolling={isRolling}
              canRoll={!activePlayer.isAI && turnPhase === 'ROLL_DICE' && !isRolling}
              onRollDice={handleRollDice}
            />
            <div className="w-full mt-2 flex items-center justify-center">
              <PlayerCornerWidget
                player={activePlayer}
                isActive={true}
                diceValue={diceValue}
                isRolling={isRolling}
                turnPhase={turnPhase}
                onRollDice={handleRollDice}
                position="bottom-left"
              />
            </div>
          </div>
        ) : (
          <>
            {/* Top Corner Widgets: Green (Top-Left) & Yellow (Top-Right) */}
            <div className="w-full flex items-center justify-between px-1 mb-2">
              <PlayerCornerWidget
                player={playerGreen}
                isActive={activePlayer.color === 'green'}
                diceValue={diceValue}
                isRolling={isRolling}
                turnPhase={turnPhase}
                onRollDice={handleRollDice}
                position="top-left"
              />
              <PlayerCornerWidget
                player={playerYellow}
                isActive={activePlayer.color === 'yellow'}
                diceValue={diceValue}
                isRolling={isRolling}
                turnPhase={turnPhase}
                onRollDice={handleRollDice}
                position="top-right"
              />
            </div>

            {/* 15x15 Ludo Board */}
            <div className="w-full relative px-0.5">
              <Board
                players={players}
                activePlayerColor={activePlayer.color}
                movablePieceIds={movablePieceIds}
                onPieceClick={handleSelectPiece}
                movingPieceId={movingPieceId}
                movingStepPosition={movingStepPosition}
                pinStyle={profile.selectedPinStyle}
                boardTheme={profile.selectedBoardTheme}
              />
            </div>

            {/* Bottom Corner Widgets: Red (Bottom-Left) & Blue (Bottom-Right) */}
            <div className="w-full flex items-center justify-between px-1 mt-2">
              <PlayerCornerWidget
                player={playerRed}
                isActive={activePlayer.color === 'red'}
                diceValue={diceValue}
                isRolling={isRolling}
                turnPhase={turnPhase}
                onRollDice={handleRollDice}
                position="bottom-left"
              />
              <PlayerCornerWidget
                player={playerBlue}
                isActive={activePlayer.color === 'blue'}
                diceValue={diceValue}
                isRolling={isRolling}
                turnPhase={turnPhase}
                onRollDice={handleRollDice}
                position="bottom-right"
              />
            </div>
          </>
        )}
      </main>

      {/* Slide-out Menu Drawer: خانه و شروع مجدد */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-sm bg-slate-900 border-2 border-yellow-400 rounded-3xl p-5 shadow-2xl relative text-white">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h2 className="text-lg font-black text-yellow-400">منوی بازی منچ</h2>
              <button
                onClick={() => setIsMenuOpen(false)}
                className="p-1 rounded-full text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              {/* خانه (Home) */}
              <button
                onClick={() => {
                  soundManager.playClick();
                  setIsMenuOpen(false);
                  setCurrentScreen('menu');
                }}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-110 font-black text-slate-950 flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer"
              >
                <Home className="w-5 h-5" />
                <span>خانه</span>
              </button>

              {/* قوانین بازی */}
              <button
                onClick={() => {
                  soundManager.playClick();
                  setIsRulesOpen(true);
                  setIsMenuOpen(false);
                }}
                className="w-full py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 font-bold flex items-center justify-center gap-2 text-slate-200 border border-slate-700 transition-all cursor-pointer"
              >
                <HelpCircle className="w-5 h-5 text-sky-400" />
                <span>قوانین بازی</span>
              </button>

              {/* تنظیم صدا */}
              <button
                onClick={() => {
                  soundManager.playClick();
                  setSettings((s) => ({ ...s, soundEnabled: !s.soundEnabled }));
                }}
                className="w-full py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 font-bold flex items-center justify-center gap-2 text-slate-200 border border-slate-700 transition-all cursor-pointer"
              >
                {settings.soundEnabled ? (
                  <>
                    <Volume2 className="w-5 h-5 text-emerald-400" />
                    <span>صدا: روشن</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="w-5 h-5 text-rose-400" />
                    <span>صدا: خاموش</span>
                  </>
                )}
              </button>

              <div className="pt-2">
                <button
                  onClick={() => setIsMenuOpen(false)}
                  className="w-full py-2.5 rounded-xl bg-slate-800/60 text-slate-400 hover:text-white text-xs font-medium text-center cursor-pointer"
                >
                  بازگشت به بازی
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Rules Modal */}
      <RulesModal isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} />

      {/* Victory Celebration Modal */}
      {winner && (
        <VictoryModal
          winner={winner}
          players={players}
          goalStep={is6PlayerMode ? GOAL_STEP_6P : 56}
          rewardCoins={matchRewardCoins}
          isBotMatch={players.some((p) => p.isAI)}
          onPlayAgain={handleRestart}
          onGoHome={() => {
            setWinner(null);
            setCurrentScreen('menu');
          }}
        />
      )}
    </div>
  );
}
