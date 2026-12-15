import type { Piece, PlayerColor } from './game';

export type OnlineGameType = 'ludo' | 'snakes';
export type OnlineLudoVariant = '2p' | '4p' | '6p' | 'team_2v2';
export type OnlineSnakesVariant = '2p' | '3p' | '4p' | '6p';
export type OnlineVariant = OnlineLudoVariant | OnlineSnakesVariant;

export interface OnlineSeat {
  seatIndex: number;
  clientId: string | null;
  name: string;
  color: PlayerColor;
  isAI: boolean;
  connected: boolean;
  team?: 1 | 2;
  // Ludo state
  pieces: Piece[];
  captures: number;
  rolledSixes: number;
  totalMoves: number;
  // Snakes & Ladders state
  position: number;
}

export interface OnlineGameEvent {
  id: string;
  type: 'ludo_roll_pass' | 'ludo_move' | 'snakes_move' | 'start';
  actorIndex: number;
  diceValue: number;
  pieceId?: number;
  fromStep?: number;
  toStep?: number;
  captured?: { seatIndex: number; pieceId: number } | null;
  fromPos?: number;
  stepPos?: number;
  finalPos?: number;
  viaSpecial?: 'ladder' | 'snake' | null;
  tripleSixForfeit?: boolean;
  at: number;
}

export interface OnlineRoomState {
  code: string;
  gameType: OnlineGameType;
  variant: OnlineVariant;
  isQuick: boolean;
  maxPlayers: number;
  hostClientId: string;
  status: 'waiting' | 'playing' | 'finished';
  phase: 'ROLL_DICE' | 'SELECT_PIECE' | 'FINISHED';
  seats: OnlineSeat[];
  currentTurnIndex: number;
  diceValue: number;
  consecutiveSixes: number;
  movablePieceIds: number[];
  winnerIndex: number | null;
  lastEvent: OnlineGameEvent | null;
}

export type ServerWsMessage =
  | { type: 'room_state'; room: OnlineRoomState }
  | { type: 'room_error'; message: string }
  | { type: 'room_left' }
  | { type: 'pong' };
