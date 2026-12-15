import { Piece, Player, PlayerColor } from '../types/game';
import { GridCoord } from './boardLogic';

/**
 * Exact Ludo King 6-Player Hexagonal Board Geometry & 78-Tile Circuit
 *
 * 6 Sectors Clockwise around the board (starting from 9 o'clock Purple arm):
 *   k = 0: Purple (Arm at 180°, Base at 10 o'clock / -150°)
 *   k = 1: Red    (Arm at -120°, Base at 12 o'clock / -90°)
 *   k = 2: Green  (Arm at -60°,  Base at 2 o'clock / -30°)
 *   k = 3: Orange (Arm at 0°,    Base at 4 o'clock / +30°)
 *   k = 4: Blue   (Arm at +60°,  Base at 6 o'clock / +90°)
 *   k = 5: Yellow (Arm at +120°, Base at 8 o'clock / +150°)
 *
 * Each arm is a 6 x 3 grid of square tiles of side TILE_SIZE (28px in 600x600 viewBox).
 * Total shared perimeter circuit = 6 * 13 = 78 tiles (steps 0..76 on circuit).
 * Home stretch = 5 colored tiles (steps 77..81).
 * Center Goal trapezoid = step 82.
 */

export const CX_6P = 300;
export const CY_6P = 300;
export const TILE_6P = 28;
export const R_INNER_6P = 48; // Center dark hexagon radius
export const R_HEX_6P = TILE_6P * 3; // 84: outer radius of the 6 goal trapezoids (edge length = 3*TILE_6P)
export const R_MID_6P = TILE_6P * 1.5 * Math.sqrt(3); // ~72.75: apothem where arm col 5 meets goal trapezoid

export const CIRCUIT_6P_LENGTH = 78;
export const GOAL_STEP_6P = 82;

export const ARM_ORDER_6P: PlayerColor[] = ['purple', 'red', 'green', 'orange', 'blue', 'yellow'];

// Outward angle in radians for each arm (0 = East/Right, +PI/2 = South/Down)
export const ARM_ANGLES_6P: Record<PlayerColor, number> = {
  purple: Math.PI,
  red: (-2 * Math.PI) / 3,
  green: -Math.PI / 3,
  orange: 0,
  blue: Math.PI / 3,
  yellow: (2 * Math.PI) / 3,
};

// Outward angle in radians for each triangular base (arm angle + 30°)
export const BASE_ANGLES_6P: Record<PlayerColor, number> = {
  purple: (-5 * Math.PI) / 6, // 10 o'clock (Top-Left)
  red: -Math.PI / 2,          // 12 o'clock (Top)
  green: -Math.PI / 6,        // 2 o'clock (Top-Right)
  orange: Math.PI / 6,        // 4 o'clock (Bottom-Right)
  blue: Math.PI / 2,          // 6 o'clock (Bottom)
  yellow: (5 * Math.PI) / 6,  // 8 o'clock (Bottom-Left)
};

export const COLOR_OFFSETS_6P: Record<PlayerColor, number> = {
  purple: 0,
  red: 13,
  green: 26,
  orange: 39,
  blue: 52,
  yellow: 65,
};

// Safe squares on the 78-tile circuit: 6 start squares (k*13) + 6 star squares (k*13 + 8)
export const SAFE_6P_INDICES = new Set<number>([
  0, 8,
  13, 21,
  26, 34,
  39, 47,
  52, 60,
  65, 73,
]);

/**
 * Returns the center coordinate of a tile (col: 0..5 outer->inner, lane: -1 | 0 | 1)
 * on arm `color`.
 */
export function getArmTileCenter6P(
  color: PlayerColor,
  col: number,
  lane: -1 | 0 | 1
): GridCoord {
  const theta = ARM_ANGLES_6P[color];
  const ux = Math.cos(theta);
  const uy = Math.sin(theta);
  // Clockwise perpendicular unit vector in screen coordinates
  const tx = -uy;
  const ty = ux;

  const radial = R_MID_6P + (5.5 - col) * TILE_6P;
  const lateral = lane * TILE_6P;

  return {
    x: CX_6P + radial * ux + lateral * tx,
    y: CY_6P + radial * uy + lateral * ty,
  };
}

/**
 * Returns the 4 SVG corners of tile (col: 0..5, lane: -1 | 0 | 1) on arm `color`.
 */
export function getArmTilePolygon6P(
  color: PlayerColor,
  col: number,
  lane: -1 | 0 | 1
): GridCoord[] {
  const theta = ARM_ANGLES_6P[color];
  const ux = Math.cos(theta);
  const uy = Math.sin(theta);
  const tx = -uy;
  const ty = ux;

  const rOuter = R_MID_6P + (6 - col) * TILE_6P;
  const rInner = R_MID_6P + (5 - col) * TILE_6P;
  const lMin = (lane - 0.5) * TILE_6P;
  const lMax = (lane + 0.5) * TILE_6P;

  const pt = (r: number, l: number): GridCoord => ({
    x: CX_6P + r * ux + l * tx,
    y: CY_6P + r * uy + l * ty,
  });

  return [
    pt(rOuter, lMin),
    pt(rOuter, lMax),
    pt(rInner, lMax),
    pt(rInner, lMin),
  ];
}

/**
 * Exact triangle vertices, white inner triangle vertices, and 4 piece sockets
 * for each of the 6 equilateral corner bases.
 */
export function getBaseGeometry6P(color: PlayerColor): {
  outerTriangle: [GridCoord, GridCoord, GridCoord];
  whiteTriangle: [GridCoord, GridCoord, GridCoord];
  sockets: GridCoord[];
  labelCenter: GridCoord;
  labelAngleDeg: number;
  tabPolygon: GridCoord[];
} {
  const idx = ARM_ORDER_6P.indexOf(color);
  const nextColor = ARM_ORDER_6P[(idx + 1) % 6];

  const theta1 = ARM_ANGLES_6P[color];
  const theta2 = ARM_ANGLES_6P[nextColor];
  const phi = BASE_ANGLES_6P[color];

  // Inner vertex shared on the R_HEX_6P circle between arm `color` and `nextColor`
  const vInner: GridCoord = {
    x: CX_6P + R_HEX_6P * Math.cos(phi),
    y: CY_6P + R_HEX_6P * Math.sin(phi),
  };

  // Two outer vertices extend 6 * TILE_6P along theta1 and theta2
  const armLen = 6 * TILE_6P;
  const vLeft: GridCoord = {
    x: vInner.x + armLen * Math.cos(theta1),
    y: vInner.y + armLen * Math.sin(theta1),
  };
  const vRight: GridCoord = {
    x: vInner.x + armLen * Math.cos(theta2),
    y: vInner.y + armLen * Math.sin(theta2),
  };

  const cx = (vInner.x + vLeft.x + vRight.x) / 3;
  const cy = (vInner.y + vLeft.y + vRight.y) / 3;

  const scalePt = (p: GridCoord, s: number): GridCoord => ({
    x: cx + s * (p.x - cx),
    y: cy + s * (p.y - cy),
  });

  const wInner = scalePt(vInner, 0.64);
  const wLeft = scalePt(vLeft, 0.64);
  const wRight = scalePt(vRight, 0.64);

  // 4 sockets arranged cleanly in the screenshot's 1-2-1 kite inside the white triangle
  const lerp = (a: GridCoord, b: GridCoord, t: number): GridCoord => ({
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  });

  const outerMid = lerp(wLeft, wRight, 0.5);
  const sockets: GridCoord[] = [
    lerp({ x: cx, y: cy }, wLeft, 0.56),
    lerp({ x: cx, y: cy }, wRight, 0.56),
    lerp({ x: cx, y: cy }, outerMid, 0.12),
    lerp({ x: cx, y: cy }, wInner, 0.58),
  ];

  // Colored outer tab along the outer edge (vLeft -> vRight)
  const edgeMid = lerp(vLeft, vRight, 0.5);
  const outUx = Math.cos(phi);
  const outUy = Math.sin(phi);
  // Tangent along outer edge
  const edgeTx = -outUy;
  const edgeTy = outUx;
  const tabHalfW = 58;
  const tabDepth = 22;

  const tabPolygon: GridCoord[] = [
    { x: edgeMid.x - tabHalfW * edgeTx, y: edgeMid.y - tabHalfW * edgeTy },
    { x: edgeMid.x + tabHalfW * edgeTx, y: edgeMid.y + tabHalfW * edgeTy },
    {
      x: edgeMid.x + tabHalfW * 0.92 * edgeTx + tabDepth * outUx,
      y: edgeMid.y + tabHalfW * 0.92 * edgeTy + tabDepth * outUy,
    },
    {
      x: edgeMid.x - tabHalfW * 0.92 * edgeTx + tabDepth * outUx,
      y: edgeMid.y - tabHalfW * 0.92 * edgeTy + tabDepth * outUy,
    },
  ];

  const labelCenter: GridCoord = {
    x: edgeMid.x + (tabDepth * 0.52) * outUx,
    y: edgeMid.y + (tabDepth * 0.52) * outUy,
  };

  // Angle of outer edge tangent in degrees; keep upright-readable where natural
  let labelAngleDeg = (Math.atan2(edgeTy, edgeTx) * 180) / Math.PI;
  if (labelAngleDeg > 90 || labelAngleDeg < -90) {
    labelAngleDeg += 180;
  }

  return {
    outerTriangle: [vInner, vLeft, vRight],
    whiteTriangle: [wInner, wLeft, wRight],
    sockets,
    labelCenter,
    labelAngleDeg,
    tabPolygon,
  };
}

export const BASE_SOCKETS_6P: Record<PlayerColor, GridCoord[]> = {
  purple: getBaseGeometry6P('purple').sockets,
  red: getBaseGeometry6P('red').sockets,
  green: getBaseGeometry6P('green').sockets,
  orange: getBaseGeometry6P('orange').sockets,
  blue: getBaseGeometry6P('blue').sockets,
  yellow: getBaseGeometry6P('yellow').sockets,
};

/**
 * 78-tile shared clockwise perimeter circuit:
 * For each sector k (0..5):
 *   0:     arm(k, col 1, +1) -> Start Square (Safe)
 *   1..4:  arm(k, col 2..5, +1) -> inward along CW lane
 *   5..10: arm(k+1, col 5..0, -1) -> outward along next arm's CCW lane (8 is Star ☆)
 *   11:    arm(k+1, col 0, 0) -> Home Entry Arrow of next color
 *   12:    arm(k+1, col 0, +1) -> outer corner before next color's Start Square
 */
export const CIRCUIT_6P_COORDS: GridCoord[] = (() => {
  const coords: GridCoord[] = [];
  for (let k = 0; k < 6; k++) {
    const color = ARM_ORDER_6P[k];
    const nextColor = ARM_ORDER_6P[(k + 1) % 6];

    // 0..4: inward on arm `color` CW lane (+1)
    for (let col = 1; col <= 5; col++) {
      coords.push(getArmTileCenter6P(color, col, 1));
    }
    // 5..10: outward on arm `nextColor` CCW lane (-1)
    for (let col = 5; col >= 0; col--) {
      coords.push(getArmTileCenter6P(nextColor, col, -1));
    }
    // 11: Home Entry Arrow tile (col 0, lane 0)
    coords.push(getArmTileCenter6P(nextColor, 0, 0));
    // 12: outer corner tile before next start (col 0, lane +1)
    coords.push(getArmTileCenter6P(nextColor, 0, 1));
  }
  return coords;
})();

/**
 * 5-tile Home Stretch for each color (steps 77..81): col 1..5 along middle lane (0)
 */
export const HOME_6P_COORDS: Record<PlayerColor, GridCoord[]> = (() => {
  const map: Partial<Record<PlayerColor, GridCoord[]>> = {};
  ARM_ORDER_6P.forEach((color) => {
    const tiles: GridCoord[] = [];
    for (let col = 1; col <= 5; col++) {
      tiles.push(getArmTileCenter6P(color, col, 0));
    }
    map[color] = tiles;
  });
  return map as Record<PlayerColor, GridCoord[]>;
})();

/**
 * Center Goal Trapezoid coordinates (step 82)
 */
export const GOAL_6P_COORDS: Record<PlayerColor, GridCoord> = (() => {
  const map: Partial<Record<PlayerColor, GridCoord>> = {};
  const rGoal = (R_INNER_6P + R_MID_6P) / 2;
  ARM_ORDER_6P.forEach((color) => {
    const theta = ARM_ANGLES_6P[color];
    map[color] = {
      x: CX_6P + Math.cos(theta) * rGoal,
      y: CY_6P + Math.sin(theta) * rGoal,
    };
  });
  return map as Record<PlayerColor, GridCoord>;
})();

export function getPieceCoord6P(color: PlayerColor, step: number, pieceId: number): GridCoord {
  if (step === -1) {
    return BASE_SOCKETS_6P[color]?.[pieceId] || { x: CX_6P, y: CY_6P };
  }
  if (step >= 0 && step <= 76) {
    const circuitIdx = ((COLOR_OFFSETS_6P[color] || 0) + step) % CIRCUIT_6P_LENGTH;
    return CIRCUIT_6P_COORDS[circuitIdx];
  }
  if (step >= 77 && step <= 81) {
    const homeIdx = step - 77;
    return HOME_6P_COORDS[color]?.[homeIdx] || { x: CX_6P, y: CY_6P };
  }
  return GOAL_6P_COORDS[color] || { x: CX_6P, y: CY_6P };
}

export function canPieceMove6P(piece: Piece, diceRoll: number, playerPieces: Piece[]): boolean {
  if (piece.isFinished || piece.step === GOAL_STEP_6P) return false;

  if (piece.step === -1) {
    if (diceRoll !== 6) return false;
    const ownPieceOnStart = playerPieces.some((p) => p.id !== piece.id && p.step === 0);
    return !ownPieceOnStart;
  }

  const targetStep = piece.step + diceRoll;
  if (targetStep > GOAL_STEP_6P) return false;

  if (targetStep < GOAL_STEP_6P) {
    const ownPieceOnTarget = playerPieces.some((p) => p.id !== piece.id && p.step === targetStep);
    if (ownPieceOnTarget) return false;
  }

  return true;
}

export function getMovablePieceIds6P(player: Player, diceRoll: number): number[] {
  return player.pieces
    .filter((piece) => canPieceMove6P(piece, diceRoll, player.pieces))
    .map((piece) => piece.id);
}

export function checkCapture6P(
  movingPlayer: Player,
  targetStep: number,
  allPlayers: Player[]
): { capturedPlayer: Player; capturedPiece: Piece } | null {
  if (targetStep < 0 || targetStep > 76) return null;

  const targetCircuitIdx = ((COLOR_OFFSETS_6P[movingPlayer.color] || 0) + targetStep) % CIRCUIT_6P_LENGTH;
  if (SAFE_6P_INDICES.has(targetCircuitIdx)) {
    return null;
  }

  for (const other of allPlayers) {
    if (other.color === movingPlayer.color) continue;
    if (movingPlayer.team && other.team && movingPlayer.team === other.team) continue;

    for (const piece of other.pieces) {
      if (piece.step >= 0 && piece.step <= 76) {
        const otherIdx = ((COLOR_OFFSETS_6P[other.color] || 0) + piece.step) % CIRCUIT_6P_LENGTH;
        if (otherIdx === targetCircuitIdx) {
          return { capturedPlayer: other, capturedPiece: piece };
        }
      }
    }
  }

  return null;
}
