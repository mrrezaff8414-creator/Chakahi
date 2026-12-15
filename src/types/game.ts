export type PlayerColor = 'red' | 'green' | 'yellow' | 'blue' | 'purple' | 'orange';

export type AIDifficulty = 'easy' | 'medium' | 'hard';

export type GameMode =
  | 'vs_bot_4p'
  | 'vs_bot_2p'
  | 'friends_2p'
  | 'friends_4p'
  | 'friends_6p'
  | 'team_2v2'
  | 'team_3v3'
  | 'online_2p'
  | 'online_4p';

export type GameState = 'MENU' | 'SETUP' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'RULES' | 'STATS';

export type TurnPhase = 'ROLL_DICE' | 'ROLLING' | 'SELECT_PIECE' | 'MOVING' | 'NEXT_TURN';

export type PinStyle = 'pin' | 'pawn3d' | 'crown_vip';
export type BoardTheme = 'classic' | 'royal' | 'emerald' | 'diamond_vip';

export interface MissionItem {
  id: string;
  title: string;
  target: number;
  progress: number;
  rewardCoins: number;
  rewardDiamonds?: number;
  claimed: boolean;
}

export interface PlayerProfile {
  playerName: string;
  level: number;
  xp: number;
  coins: number;
  diamonds: number;
  selectedPinStyle: PinStyle;
  ownedPinStyles: PinStyle[];
  selectedBoardTheme: BoardTheme;
  ownedBoardThemes: BoardTheme[];
  lastSpinAt: number;
  missionsCompletedAt: number | null;
  claimedInboxIds: string[];
  missions: MissionItem[];
}

export interface Piece {
  id: number; // 0, 1, 2, 3
  color: PlayerColor;
  /**
   * step representation:
   * -1: in base / yard
   * 0: on starting square (right outside doorway)
   * 1 .. maxCircuit: on circuit track
   * circuitEnd+1 .. goal: in color home stretch
   * goal: finished
   */
  step: number;
  isFinished: boolean;
}

export interface Player {
  id: string;
  name: string; // "شما", "bot1", "bot2", "bot3" or player names
  color: PlayerColor;
  isAI: boolean;
  team?: 1 | 2; // For 2VS2 and 3VS3
  difficulty: AIDifficulty;
  pieces: Piece[];
  rank?: number;
  stats: {
    captures: number;
    rolledSixes: number;
    totalMoves: number;
  };
}

export interface GameSettings {
  soundEnabled: boolean;
  musicEnabled: boolean;
  animationSpeed: 'normal' | 'fast';
  autoRollAI: boolean;
  autoMoveSinglePiece: boolean;
}

export interface GameHistoryItem {
  id: string;
  date: string;
  winnerName: string;
  winnerColor: PlayerColor;
  playerCount: number;
  mode: string;
  totalCaptures: number;
  durationSeconds: number;
}

export interface OverallStats {
  gamesPlayed: number;
  totalCaptures: number;
  totalSixes: number;
  winsByColor: Record<PlayerColor, number>;
  history: GameHistoryItem[];
}
