import { Piece, Player } from '../types/game';
import {
  COLOR_OFFSETS,
  canPieceMove,
  checkCapture,
  isCircuitIndexSafe,
} from './boardLogic';
import {
  CIRCUIT_6P_LENGTH,
  COLOR_OFFSETS_6P,
  GOAL_STEP_6P,
  SAFE_6P_INDICES,
  canPieceMove6P,
  checkCapture6P,
} from './boardLogic6P';

/**
 * Checks if a circuit position is currently in danger (any opponent is 1..6 steps behind)
 */
function isPositionThreatened(
  circuitIdx: number,
  currentPlayer: Player,
  allPlayers: Player[],
  is6PlayerMode: boolean
): boolean {
  if (is6PlayerMode ? SAFE_6P_INDICES.has(circuitIdx) : isCircuitIndexSafe(circuitIdx)) {
    return false;
  }

  const circuitLen = is6PlayerMode ? CIRCUIT_6P_LENGTH : 52;
  const maxCircuitStep = is6PlayerMode ? 76 : 50;
  const offsets = is6PlayerMode ? COLOR_OFFSETS_6P : COLOR_OFFSETS;

  for (const otherPlayer of allPlayers) {
    if (otherPlayer.color === currentPlayer.color) continue;
    if (currentPlayer.team && otherPlayer.team && currentPlayer.team === otherPlayer.team) continue;
    for (const piece of otherPlayer.pieces) {
      if (piece.step >= 0 && piece.step <= maxCircuitStep) {
        const otherCircuitIdx = ((offsets[otherPlayer.color] || 0) + piece.step) % circuitLen;
        const dist = (circuitIdx - otherCircuitIdx + circuitLen) % circuitLen;
        if (dist >= 1 && dist <= 6) {
          return true;
        }
      }
    }
  }
  return false;
}

/**
 * Intelligent AI Move Evaluator supporting both 4P (56 steps) and 6P (82 steps)
 */
export function chooseBestPieceForAI(
  player: Player,
  diceRoll: number,
  allPlayers: Player[],
  is6PlayerMode: boolean = false
): number | null {
  const movablePieces = player.pieces.filter((piece) =>
    is6PlayerMode
      ? canPieceMove6P(piece, diceRoll, player.pieces)
      : canPieceMove(piece, diceRoll, player.pieces)
  );

  if (movablePieces.length === 0) return null;
  if (movablePieces.length === 1) return movablePieces[0].id;

  const goalStep = is6PlayerMode ? GOAL_STEP_6P : 56;
  const homeStartStep = is6PlayerMode ? 77 : 51;
  const maxCircuitStep = is6PlayerMode ? 76 : 50;
  const circuitLen = is6PlayerMode ? CIRCUIT_6P_LENGTH : 52;
  const offsets = is6PlayerMode ? COLOR_OFFSETS_6P : COLOR_OFFSETS;

  const evaluateCapture = (targetStep: number) =>
    is6PlayerMode
      ? checkCapture6P(player, targetStep, allPlayers)
      : checkCapture(player, targetStep, allPlayers);

  const isSafeIdx = (idx: number) =>
    is6PlayerMode ? SAFE_6P_INDICES.has(idx) : isCircuitIndexSafe(idx);

  // Easy Difficulty: Random Choice
  if (player.difficulty === 'easy') {
    const randomIndex = Math.floor(Math.random() * movablePieces.length);
    return movablePieces[randomIndex].id;
  }

  // Medium Difficulty: Rule-based Heuristic
  if (player.difficulty === 'medium') {
    for (const piece of movablePieces) {
      if (piece.step + diceRoll === goalStep) return piece.id;
    }
    for (const piece of movablePieces) {
      const targetStep = piece.step === -1 ? 0 : piece.step + diceRoll;
      if (evaluateCapture(targetStep)) {
        return piece.id;
      }
    }
    if (diceRoll === 6) {
      const basePiece = movablePieces.find((p) => p.step === -1);
      if (basePiece) return basePiece.id;
    }
    for (const piece of movablePieces) {
      const targetStep = piece.step === -1 ? 0 : piece.step + diceRoll;
      if (targetStep >= 0 && targetStep <= maxCircuitStep) {
        const targetCircuitIdx = (offsets[player.color] + targetStep) % circuitLen;
        if (isSafeIdx(targetCircuitIdx)) {
          return piece.id;
        }
      }
    }
    movablePieces.sort((a, b) => b.step - a.step);
    return movablePieces[0].id;
  }

  // Hard Difficulty: Full Tactical Scoring
  let bestPiece: Piece = movablePieces[0];
  let highestScore = -Infinity;

  for (const piece of movablePieces) {
    let score = 0;
    const isFromBase = piece.step === -1;
    const targetStep = isFromBase ? 0 : piece.step + diceRoll;

    if (targetStep === goalStep) {
      score += 2000;
    }

    if (targetStep >= homeStartStep && targetStep < goalStep) {
      score += 600 + targetStep * 10;
    }

    const captureResult = evaluateCapture(targetStep);
    if (captureResult) {
      score += 1000 + captureResult.capturedPiece.step * 8;
    }

    if (!isFromBase && piece.step >= 0 && piece.step <= maxCircuitStep) {
      const currentCircuitIdx = (offsets[player.color] + piece.step) % circuitLen;
      if (isPositionThreatened(currentCircuitIdx, player, allPlayers, is6PlayerMode)) {
        score += 700;
      }
    }

    if (isFromBase && diceRoll === 6) {
      score += 550;
      const trappedCount = player.pieces.filter((p) => p.step === -1).length;
      score += trappedCount * 60;
    }

    if (targetStep >= 0 && targetStep <= maxCircuitStep) {
      const targetCircuitIdx = (offsets[player.color] + targetStep) % circuitLen;
      if (isSafeIdx(targetCircuitIdx)) {
        score += 400;
      } else if (isPositionThreatened(targetCircuitIdx, player, allPlayers, is6PlayerMode)) {
        score -= 500;
      }
    }

    score += targetStep * 7;

    if (score > highestScore) {
      highestScore = score;
      bestPiece = piece;
    }
  }

  return bestPiece.id;
}
