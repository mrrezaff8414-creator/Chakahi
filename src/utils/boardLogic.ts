import { Piece, Player, PlayerColor } from '../types/game';

export interface GridCoord {
  x: number;
  y: number;
}

/**
 * Official 15x15 Ludo Board Topology matching the exact uploaded layout:
 * Grid: x (0 to 14), y (0 to 14)
 * Clockwise 52-tile shared perimeter circuit:
 *
 * Bases:
 * - Top-Left (x: 0..5, y: 0..5): GREEN
 * - Top-Right (x: 9..14, y: 0..5): YELLOW
 * - Bottom-Right (x: 9..14, y: 9..14): BLUE
 * - Bottom-Left (x: 0..5, y: 9..14): RED (Player 1 / You)
 *
 * Circuit Starting Squares (دم در پایگاه هر بازیکن):
 * - Green Start: (1, 6)   - offset 0
 * - Yellow Start: (8, 1)  - offset 13
 * - Blue Start: (13, 8)   - offset 26
 * - Red Start: (6, 13)    - offset 39
 */
export const CIRCUIT_COORDS: GridCoord[] = [
  /* 0 - Green Start (Safe) */   { x: 1, y: 6 },
  /* 1 */                        { x: 2, y: 6 },
  /* 2 */                        { x: 3, y: 6 },
  /* 3 */                        { x: 4, y: 6 },
  /* 4 */                        { x: 5, y: 6 },
  /* 5 */                        { x: 6, y: 5 },
  /* 6 */                        { x: 6, y: 4 },
  /* 7 */                        { x: 6, y: 3 },
  /* 8 - Safe Star */            { x: 6, y: 2 },
  /* 9 */                        { x: 6, y: 1 },
  /* 10 */                       { x: 6, y: 0 },
  /* 11 - Yellow Home Entry */   { x: 7, y: 0 },
  /* 12 */                       { x: 8, y: 0 },
  /* 13 - Yellow Start (Safe) */ { x: 8, y: 1 },
  /* 14 */                       { x: 8, y: 2 },
  /* 15 */                       { x: 8, y: 3 },
  /* 16 */                       { x: 8, y: 4 },
  /* 17 */                       { x: 8, y: 5 },
  /* 18 */                       { x: 9, y: 6 },
  /* 19 */                       { x: 10, y: 6 },
  /* 20 */                       { x: 11, y: 6 },
  /* 21 - Safe Star */           { x: 12, y: 6 },
  /* 22 */                       { x: 13, y: 6 },
  /* 23 */                       { x: 14, y: 6 },
  /* 24 - Blue Home Entry */     { x: 14, y: 7 },
  /* 25 */                       { x: 14, y: 8 },
  /* 26 - Blue Start (Safe) */   { x: 13, y: 8 },
  /* 27 */                       { x: 12, y: 8 },
  /* 28 */                       { x: 11, y: 8 },
  /* 29 */                       { x: 10, y: 8 },
  /* 30 */                       { x: 9, y: 8 },
  /* 31 */                       { x: 8, y: 9 },
  /* 32 */                       { x: 8, y: 10 },
  /* 33 */                       { x: 8, y: 11 },
  /* 34 - Safe Star */           { x: 8, y: 12 },
  /* 35 */                       { x: 8, y: 13 },
  /* 36 */                       { x: 8, y: 14 },
  /* 37 - Red Home Entry */      { x: 7, y: 14 },
  /* 38 */                       { x: 6, y: 14 },
  /* 39 - Red Start (Safe) */    { x: 6, y: 13 },
  /* 40 */                       { x: 6, y: 12 },
  /* 41 */                       { x: 6, y: 11 },
  /* 42 */                       { x: 6, y: 10 },
  /* 43 */                       { x: 6, y: 9 },
  /* 44 */                       { x: 5, y: 8 },
  /* 45 */                       { x: 4, y: 8 },
  /* 46 */                       { x: 3, y: 8 },
  /* 47 - Safe Star */           { x: 2, y: 8 },
  /* 48 */                       { x: 1, y: 8 },
  /* 49 */                       { x: 0, y: 8 },
  /* 50 - Green Home Entry */    { x: 0, y: 7 },
  /* 51 */                       { x: 0, y: 6 },
];

export const COLOR_OFFSETS: Record<PlayerColor, number> = {
  green: 0,
  yellow: 13,
  blue: 26,
  red: 39,
  orange: 0,
  purple: 26,
};

// Safe circuit indices (4 starts + 4 stars = 8 safe squares)
export const SAFE_CIRCUIT_INDICES = new Set<number>([0, 8, 13, 21, 26, 34, 39, 47]);

// 5 Private Home Track tiles for each color leading into center goal
export const HOME_TRACK_COORDS: Record<PlayerColor, GridCoord[]> = {
  // Green home track (Left arm middle row: x 1..5, y 7) -> enters Green Center Triangle (Left)
  green: [
    { x: 1, y: 7 }, { x: 2, y: 7 }, { x: 3, y: 7 }, { x: 4, y: 7 }, { x: 5, y: 7 }
  ],
  // Yellow home track (Top arm middle column: x 7, y 1..5) -> enters Yellow Center Triangle (Top)
  yellow: [
    { x: 7, y: 1 }, { x: 7, y: 2 }, { x: 7, y: 3 }, { x: 7, y: 4 }, { x: 7, y: 5 }
  ],
  // Blue home track (Right arm middle row: x 13..9, y 7) -> enters Blue Center Triangle (Right)
  blue: [
    { x: 13, y: 7 }, { x: 12, y: 7 }, { x: 11, y: 7 }, { x: 10, y: 7 }, { x: 9, y: 7 }
  ],
  // Red home track (Bottom arm middle column: x 7, y 13..9) -> enters Red Center Triangle (Bottom)
  red: [
    { x: 7, y: 13 }, { x: 7, y: 12 }, { x: 7, y: 11 }, { x: 7, y: 10 }, { x: 7, y: 9 }
  ],
  orange: [
    { x: 1, y: 7 }, { x: 2, y: 7 }, { x: 3, y: 7 }, { x: 4, y: 7 }, { x: 5, y: 7 }
  ],
  purple: [
    { x: 13, y: 7 }, { x: 12, y: 7 }, { x: 11, y: 7 }, { x: 10, y: 7 }, { x: 9, y: 7 }
  ],
};

// Center Goal Coordinates (step 56) inside each center triangle
export const GOAL_COORDS: Record<PlayerColor, GridCoord> = {
  green: { x: 6.2, y: 7 },
  yellow: { x: 7, y: 6.2 },
  blue: { x: 7.8, y: 7 },
  red: { x: 7, y: 7.8 },
  orange: { x: 6.2, y: 7 },
  purple: { x: 7.8, y: 7 },
};

// Base piece socket locations inside the corner bases (step -1):
export const BASE_PIECE_COORDS: Record<PlayerColor, GridCoord[]> = {
  green: [
    { x: 1.8, y: 1.8 }, { x: 3.8, y: 1.8 },
    { x: 1.8, y: 3.8 }, { x: 3.8, y: 3.8 },
  ],
  yellow: [
    { x: 10.8, y: 1.8 }, { x: 12.8, y: 1.8 },
    { x: 10.8, y: 3.8 }, { x: 12.8, y: 3.8 },
  ],
  blue: [
    { x: 10.8, y: 10.8 }, { x: 12.8, y: 10.8 },
    { x: 10.8, y: 12.8 }, { x: 12.8, y: 12.8 },
  ],
  red: [
    { x: 1.8, y: 10.8 }, { x: 3.8, y: 10.8 },
    { x: 1.8, y: 12.8 }, { x: 3.8, y: 12.8 },
  ],
  orange: [
    { x: 1.8, y: 6.8 }, { x: 3.8, y: 6.8 },
    { x: 1.8, y: 8.8 }, { x: 3.8, y: 8.8 },
  ],
  purple: [
    { x: 10.8, y: 6.8 }, { x: 12.8, y: 6.8 },
    { x: 10.8, y: 8.8 }, { x: 12.8, y: 8.8 },
  ],
};

export const COLOR_CONFIG: Record<
  PlayerColor,
  {
    nameFa: string;
    labelEn: string;
    playerLabel: string;
    bgHex: string;
    darkHex: string;
    lightHex: string;
    borderHex: string;
    textClass: string;
    startCoord: GridCoord;
  }
> = {
  red: {
    nameFa: 'قرمز',
    labelEn: 'Red',
    playerLabel: 'Player 1',
    bgHex: '#E52521',
    darkHex: '#991B1B',
    lightHex: '#FCA5A5',
    borderHex: '#DC2626',
    textClass: 'text-red-500',
    startCoord: { x: 6, y: 13 },
  },
  green: {
    nameFa: 'سبز',
    labelEn: 'Green',
    playerLabel: 'Player 2',
    bgHex: '#009A44',
    darkHex: '#047857',
    lightHex: '#A7F3D0',
    borderHex: '#059669',
    textClass: 'text-emerald-500',
    startCoord: { x: 1, y: 6 },
  },
  yellow: {
    nameFa: 'زرد',
    labelEn: 'Yellow',
    playerLabel: 'Player 3',
    bgHex: '#FFD200',
    darkHex: '#854D0E',
    lightHex: '#FEF08A',
    borderHex: '#CA8A04',
    textClass: 'text-yellow-400',
    startCoord: { x: 8, y: 1 },
  },
  blue: {
    nameFa: 'آبی',
    labelEn: 'Blue',
    playerLabel: 'Player 4',
    bgHex: '#1EA7FD',
    darkHex: '#0284C7',
    lightHex: '#BAE6FD',
    borderHex: '#0284C7',
    textClass: 'text-sky-400',
    startCoord: { x: 13, y: 8 },
  },
  orange: {
    nameFa: 'نارنجی',
    labelEn: 'Orange',
    playerLabel: 'Player 5',
    bgHex: '#F97316',
    darkHex: '#C2410C',
    lightHex: '#FED7AA',
    borderHex: '#EA580C',
    textClass: 'text-orange-400',
    startCoord: { x: 1, y: 6 },
  },
  purple: {
    nameFa: 'بنفش',
    labelEn: 'Purple',
    playerLabel: 'Player 6',
    bgHex: '#A855F7',
    darkHex: '#7E22CE',
    lightHex: '#E9D5FF',
    borderHex: '#9333EA',
    textClass: 'text-purple-400',
    startCoord: { x: 13, y: 8 },
  },
};

/**
 * Returns exact (x, y) board coordinate (0..14) for a piece.
 */
export function getPieceCoord(color: PlayerColor, step: number, pieceId: number): GridCoord {
  if (step === -1) {
    return BASE_PIECE_COORDS[color]?.[pieceId] || { x: 0, y: 0 };
  }
  if (step >= 0 && step <= 50) {
    const circuitIdx = ((COLOR_OFFSETS[color] || 0) + step) % 52;
    return CIRCUIT_COORDS[circuitIdx];
  }
  if (step >= 51 && step <= 55) {
    const homeIdx = step - 51;
    return HOME_TRACK_COORDS[color]?.[homeIdx] || { x: 7, y: 7 };
  }
  return GOAL_COORDS[color] || { x: 7, y: 7 };
}

export function getCircuitIndex(color: PlayerColor, step: number): number {
  if (step >= 0 && step <= 50) {
    return ((COLOR_OFFSETS[color] || 0) + step) % 52;
  }
  return -1;
}

export function isCircuitIndexSafe(circuitIdx: number): boolean {
  return SAFE_CIRCUIT_INDICES.has(circuitIdx);
}

export function canPieceMove(piece: Piece, diceRoll: number, playerPieces: Piece[]): boolean {
  if (piece.isFinished || piece.step === 56) return false;

  // In base: need a 6 to enter starting square (step 0 - right outside own base doorway)
  if (piece.step === -1) {
    if (diceRoll !== 6) return false;
    const ownPieceOnStart = playerPieces.some((p) => p.id !== piece.id && p.step === 0);
    return !ownPieceOnStart;
  }

  // Active on track or home stretch
  const targetStep = piece.step + diceRoll;
  if (targetStep > 56) return false; // Exact roll needed to enter goal (56)

  // Check if landing on your own piece
  if (targetStep < 56) {
    const ownPieceOnTarget = playerPieces.some((p) => p.id !== piece.id && p.step === targetStep);
    if (ownPieceOnTarget) return false;
  }

  return true;
}

export function getMovablePieceIds(player: Player, diceRoll: number): number[] {
  return player.pieces
    .filter((piece) => canPieceMove(piece, diceRoll, player.pieces))
    .map((piece) => piece.id);
}

export function checkCapture(
  movingPlayer: Player,
  targetStep: number,
  allPlayers: Player[]
): { capturedPlayer: Player; capturedPiece: Piece } | null {
  if (targetStep < 0 || targetStep > 50) return null;

  const targetCircuitIdx = ((COLOR_OFFSETS[movingPlayer.color] || 0) + targetStep) % 52;

  // Safe squares protect against captures
  if (isCircuitIndexSafe(targetCircuitIdx)) {
    return null;
  }

  for (const otherPlayer of allPlayers) {
    if (otherPlayer.color === movingPlayer.color) continue;
    // Teammates in 2VS2 and 3VS3 cannot capture each other!
    if (movingPlayer.team && otherPlayer.team && movingPlayer.team === otherPlayer.team) {
      continue;
    }

    for (const piece of otherPlayer.pieces) {
      if (piece.step >= 0 && piece.step <= 50) {
        const otherCircuitIdx = ((COLOR_OFFSETS[otherPlayer.color] || 0) + piece.step) % 52;
        if (otherCircuitIdx === targetCircuitIdx) {
          return { capturedPlayer: otherPlayer, capturedPiece: piece };
        }
      }
    }
  }

  return null;
}

export function toPersianDigits(n: number | string): string {
  const farsiDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return n.toString().replace(/[0-9]/g, (w) => farsiDigits[+w]);
}
