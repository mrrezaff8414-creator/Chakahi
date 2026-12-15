import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type PlayerColor = 'red' | 'green' | 'yellow' | 'blue' | 'purple' | 'orange';
type OnlineGameType = 'ludo' | 'snakes';
type OnlineVariant = '2p' | '3p' | '4p' | '6p' | 'team_2v2';

interface PieceState {
  id: number;
  color: PlayerColor;
  step: number;
  isFinished: boolean;
}

interface SeatState {
  seatIndex: number;
  clientId: string | null;
  name: string;
  color: PlayerColor;
  isAI: boolean;
  connected: boolean;
  team?: 1 | 2;
  pieces: PieceState[];
  captures: number;
  rolledSixes: number;
  totalMoves: number;
  position: number;
}

interface GameEvent {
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

interface Room {
  code: string;
  gameType: OnlineGameType;
  variant: OnlineVariant;
  isQuick: boolean;
  maxPlayers: number;
  hostClientId: string;
  status: 'waiting' | 'playing' | 'finished';
  phase: 'ROLL_DICE' | 'SELECT_PIECE' | 'FINISHED';
  seats: SeatState[];
  currentTurnIndex: number;
  diceValue: number;
  consecutiveSixes: number;
  movablePieceIds: number[];
  winnerIndex: number | null;
  lastEvent: GameEvent | null;
  updatedAt: number;
  botTimer?: ReturnType<typeof setTimeout>;
}

const PORT = Number(process.env.PORT) || 3000;
const ROOM_TTL_MS = 2 * 60 * 60 * 1000;

// Ludo 4P Constants (synced with src/utils/boardLogic.ts)
const LUDO_4P_OFFSETS: Record<PlayerColor, number> = {
  green: 0,
  yellow: 13,
  blue: 26,
  red: 39,
  orange: 0,
  purple: 26,
};
const LUDO_4P_SAFE = new Set<number>([0, 8, 13, 21, 26, 34, 39, 47]);

// Ludo 6P Constants (synced with src/utils/boardLogic6P.ts)
const LUDO_6P_OFFSETS: Record<PlayerColor, number> = {
  purple: 0,
  red: 13,
  green: 26,
  orange: 39,
  blue: 52,
  yellow: 65,
};
const LUDO_6P_SAFE = new Set<number>([0, 8, 13, 21, 26, 34, 39, 47, 52, 60, 65, 73]);

// Snakes & Ladders Constants (synced with SnakesLaddersGame.tsx)
const SNAKES_LADDERS_MAP = new Map<number, number>([
  [4, 25],
  [13, 46],
  [33, 49],
  [42, 63],
  [50, 69],
  [62, 81],
  [74, 92],
]);
const SNAKES_HEADS_MAP = new Map<number, number>([
  [27, 5],
  [40, 3],
  [43, 18],
  [54, 31],
  [66, 45],
  [76, 58],
  [89, 53],
  [99, 41],
]);

const rooms = new Map<string, Room>();
const clientSockets = new Map<WebSocket, { clientId: string; roomCode: string | null }>();

function sanitizeName(raw: unknown, fallback: string): string {
  const str = typeof raw === 'string' ? raw.trim().slice(0, 20) : '';
  return str || fallback;
}

function generateRoomCode(): string {
  for (let i = 0; i < 40; i++) {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    if (!rooms.has(code)) return code;
  }
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function makePieces(color: PlayerColor): PieceState[] {
  return [0, 1, 2, 3].map((id) => ({
    id,
    color,
    step: -1,
    isFinished: false,
  }));
}

function getSeatConfigs(
  gameType: OnlineGameType,
  variant: OnlineVariant
): { color: PlayerColor; team?: 1 | 2 }[] {
  if (gameType === 'snakes') {
    const order: PlayerColor[] = ['blue', 'red', 'green', 'yellow', 'orange', 'purple'];
    const count = variant === '2p' ? 2 : variant === '3p' ? 3 : variant === '6p' ? 6 : 4;
    return order.slice(0, count).map((color) => ({ color }));
  }

  if (variant === '2p') {
    return [{ color: 'red' }, { color: 'yellow' }];
  }
  if (variant === '6p') {
    return [
      { color: 'blue' },
      { color: 'yellow' },
      { color: 'purple' },
      { color: 'red' },
      { color: 'green' },
      { color: 'orange' },
    ];
  }
  if (variant === 'team_2v2') {
    return [
      { color: 'red', team: 1 },
      { color: 'green', team: 2 },
      { color: 'yellow', team: 1 },
      { color: 'blue', team: 2 },
    ];
  }
  return [{ color: 'red' }, { color: 'green' }, { color: 'yellow' }, { color: 'blue' }];
}

function serializeRoom(room: Room) {
  return {
    code: room.code,
    gameType: room.gameType,
    variant: room.variant,
    isQuick: room.isQuick,
    maxPlayers: room.maxPlayers,
    hostClientId: room.hostClientId,
    status: room.status,
    phase: room.phase,
    seats: room.seats,
    currentTurnIndex: room.currentTurnIndex,
    diceValue: room.diceValue,
    consecutiveSixes: room.consecutiveSixes,
    movablePieceIds: room.movablePieceIds,
    winnerIndex: room.winnerIndex,
    lastEvent: room.lastEvent,
  };
}

function sendJson(ws: WebSocket, payload: unknown) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastRoom(room: Room) {
  room.updatedAt = Date.now();
  const payload = JSON.stringify({ type: 'room_state', room: serializeRoom(room) });
  for (const [ws, meta] of clientSockets.entries()) {
    if (meta.roomCode === room.code && ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    }
  }
}

function getMovableIdsLudo(seat: SeatState, roll: number, is6P: boolean): number[] {
  const goalStep = is6P ? 82 : 56;
  return seat.pieces
    .filter((piece) => {
      if (piece.isFinished || piece.step === goalStep) return false;
      if (piece.step === -1) {
        if (roll !== 6) return false;
        return !seat.pieces.some((p) => p.id !== piece.id && p.step === 0);
      }
      const target = piece.step + roll;
      if (target > goalStep) return false;
      if (target < goalStep) {
        if (seat.pieces.some((p) => p.id !== piece.id && p.step === target)) {
          return false;
        }
      }
      return true;
    })
    .map((p) => p.id);
}

function checkCaptureLudo(
  mover: SeatState,
  targetStep: number,
  seats: SeatState[],
  is6P: boolean
): { seatIndex: number; pieceId: number } | null {
  const maxCircuit = is6P ? 76 : 50;
  if (targetStep < 0 || targetStep > maxCircuit) return null;

  const circuitLen = is6P ? 78 : 52;
  const offsets = is6P ? LUDO_6P_OFFSETS : LUDO_4P_OFFSETS;
  const safeSet = is6P ? LUDO_6P_SAFE : LUDO_4P_SAFE;

  const targetIdx = ((offsets[mover.color] || 0) + targetStep) % circuitLen;
  if (safeSet.has(targetIdx)) return null;

  for (const other of seats) {
    if (other.seatIndex === mover.seatIndex) continue;
    if (mover.team && other.team && mover.team === other.team) continue;

    for (const piece of other.pieces) {
      if (piece.step >= 0 && piece.step <= maxCircuit) {
        const otherIdx = ((offsets[other.color] || 0) + piece.step) % circuitLen;
        if (otherIdx === targetIdx) {
          return { seatIndex: other.seatIndex, pieceId: piece.id };
        }
      }
    }
  }
  return null;
}

function advanceLudoTurn(room: Room) {
  const goalStep = room.variant === '6p' ? 82 : 56;
  room.consecutiveSixes = 0;
  room.movablePieceIds = [];
  let nextIdx = (room.currentTurnIndex + 1) % room.seats.length;
  let guard = 0;
  while (
    guard < room.seats.length &&
    room.seats[nextIdx].pieces.every((p) => p.isFinished || p.step === goalStep)
  ) {
    nextIdx = (nextIdx + 1) % room.seats.length;
    guard++;
  }
  room.currentTurnIndex = nextIdx;
  room.phase = 'ROLL_DICE';
}

function chooseBestPieceForServerBot(room: Room, seat: SeatState, roll: number): number {
  const is6P = room.variant === '6p';
  const goalStep = is6P ? 82 : 56;
  const maxCircuit = is6P ? 76 : 50;
  const circuitLen = is6P ? 78 : 52;
  const offsets = is6P ? LUDO_6P_OFFSETS : LUDO_4P_OFFSETS;
  const safeSet = is6P ? LUDO_6P_SAFE : LUDO_4P_SAFE;

  let bestId = room.movablePieceIds[0];
  let bestScore = -99999;

  for (const id of room.movablePieceIds) {
    const pc = seat.pieces.find((p) => p.id === id);
    if (!pc) continue;
    const target = pc.step === -1 ? 0 : pc.step + roll;
    let score = target * 2;
    if (pc.step === -1) score += 200;
    if (target === goalStep) score += 500;
    if (checkCaptureLudo(seat, target, room.seats, is6P)) score += 380;
    if (target >= 0 && target <= maxCircuit) {
      const idx = ((offsets[seat.color] || 0) + target) % circuitLen;
      if (safeSet.has(idx)) score += 80;
    }
    if (score > bestScore) {
      bestScore = score;
      bestId = id;
    }
  }
  return bestId;
}

function scheduleBotIfNeeded(room: Room) {
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = undefined;
  }
  if (room.status !== 'playing') return;
  const active = room.seats[room.currentTurnIndex];
  if (!active || !active.isAI) return;

  room.botTimer = setTimeout(() => {
    const r = rooms.get(room.code);
    if (!r || r.status !== 'playing') return;
    const actor = r.seats[r.currentTurnIndex];
    if (!actor || !actor.isAI) return;

    if (r.phase === 'ROLL_DICE') {
      executeRoll(r);
    } else if (r.phase === 'SELECT_PIECE' && r.movablePieceIds.length > 0) {
      const chosenId = chooseBestPieceForServerBot(r, actor, r.diceValue);
      executeSelectPiece(r, chosenId);
    }
  }, 950);
}

function executeRoll(room: Room) {
  if (room.status !== 'playing' || room.phase !== 'ROLL_DICE') return;
  const actor = room.seats[room.currentTurnIndex];
  if (!actor) return;

  const roll = Math.floor(Math.random() * 6) + 1;
  room.diceValue = roll;

  if (room.gameType === 'snakes') {
    const fromPos = actor.position;
    let stepPos = fromPos;
    let finalPos = fromPos;
    let viaSpecial: 'ladder' | 'snake' | null = null;

    if (fromPos === 0) {
      // Locked at start: ONLY rolling 1 unlocks onto tile 1 (not 6)
      if (roll === 1) {
        stepPos = 1;
        finalPos = 1;
        actor.position = 1;
      }
    } else {
      const candidate = fromPos + roll;
      if (candidate <= 100) {
        stepPos = candidate;
        finalPos = candidate;
        if (SNAKES_LADDERS_MAP.has(candidate)) {
          finalPos = SNAKES_LADDERS_MAP.get(candidate)!;
          viaSpecial = 'ladder';
        } else if (SNAKES_HEADS_MAP.has(candidate)) {
          finalPos = SNAKES_HEADS_MAP.get(candidate)!;
          viaSpecial = 'snake';
        }
        actor.position = finalPos;
      }
    }

    room.lastEvent = {
      id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: 'snakes_move',
      actorIndex: room.currentTurnIndex,
      diceValue: roll,
      fromPos,
      stepPos,
      finalPos,
      viaSpecial,
      at: Date.now(),
    };

    if (finalPos === 100) {
      room.status = 'finished';
      room.phase = 'FINISHED';
      room.winnerIndex = room.currentTurnIndex;
    } else {
      // Turn always passes in Snakes & Ladders (no bonus roll on 6)
      room.currentTurnIndex = (room.currentTurnIndex + 1) % room.seats.length;
    }

    broadcastRoom(room);
    scheduleBotIfNeeded(room);
    return;
  }

  // Ludo roll
  const nextSixes = roll === 6 ? room.consecutiveSixes + 1 : 0;
  room.consecutiveSixes = nextSixes;

  if (nextSixes >= 3) {
    const actorIndex = room.currentTurnIndex;
    advanceLudoTurn(room);
    room.lastEvent = {
      id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: 'ludo_roll_pass',
      actorIndex,
      diceValue: roll,
      tripleSixForfeit: true,
      at: Date.now(),
    };
    broadcastRoom(room);
    scheduleBotIfNeeded(room);
    return;
  }

  if (roll === 6) {
    actor.rolledSixes += 1;
  }

  const is6P = room.variant === '6p';
  const movables = getMovableIdsLudo(actor, roll, is6P);
  room.movablePieceIds = movables;

  if (movables.length === 0) {
    const actorIndex = room.currentTurnIndex;
    advanceLudoTurn(room);
    room.lastEvent = {
      id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: 'ludo_roll_pass',
      actorIndex,
      diceValue: roll,
      at: Date.now(),
    };
    broadcastRoom(room);
    scheduleBotIfNeeded(room);
    return;
  }

  room.phase = 'SELECT_PIECE';
  room.lastEvent = {
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type: 'ludo_roll_pass',
    actorIndex: room.currentTurnIndex,
    diceValue: roll,
    at: Date.now(),
  };
  broadcastRoom(room);
  scheduleBotIfNeeded(room);
}

function executeSelectPiece(room: Room, pieceId: number) {
  if (room.status !== 'playing' || room.phase !== 'SELECT_PIECE') return;
  if (!room.movablePieceIds.includes(pieceId)) return;

  const actor = room.seats[room.currentTurnIndex];
  const piece = actor?.pieces.find((p) => p.id === pieceId);
  if (!actor || !piece) return;

  const is6P = room.variant === '6p';
  const goalStep = is6P ? 82 : 56;
  const fromStep = piece.step;
  const targetStep = fromStep === -1 ? 0 : fromStep + room.diceValue;

  const capture = checkCaptureLudo(actor, targetStep, room.seats, is6P);

  piece.step = targetStep;
  piece.isFinished = targetStep === goalStep;
  actor.totalMoves += 1;
  if (capture) {
    actor.captures += 1;
    const victimSeat = room.seats[capture.seatIndex];
    const victimPiece = victimSeat?.pieces.find((p) => p.id === capture.pieceId);
    if (victimPiece) {
      victimPiece.step = -1;
      victimPiece.isFinished = false;
    }
  }

  // Win check
  let matchEnded = false;
  if (actor.team) {
    const teamSeats = room.seats.filter((s) => s.team === actor.team);
    matchEnded = teamSeats.every((ts) =>
      ts.pieces.every((pc) => pc.isFinished || pc.step === goalStep)
    );
  } else {
    matchEnded = room.isQuick
      ? actor.pieces.some((pc) => pc.isFinished || pc.step === goalStep)
      : actor.pieces.every((pc) => pc.isFinished || pc.step === goalStep);
  }

  const actorIndex = room.currentTurnIndex;
  room.movablePieceIds = [];
  room.lastEvent = {
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type: 'ludo_move',
    actorIndex,
    diceValue: room.diceValue,
    pieceId,
    fromStep,
    toStep: targetStep,
    captured: capture,
    at: Date.now(),
  };

  if (matchEnded) {
    room.status = 'finished';
    room.phase = 'FINISHED';
    room.winnerIndex = actorIndex;
  } else if (room.diceValue === 6) {
    room.phase = 'ROLL_DICE';
  } else {
    advanceLudoTurn(room);
  }

  broadcastRoom(room);
  scheduleBotIfNeeded(room);
}

async function bootstrap() {
  const app = express();
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  // Periodic room cleanup
  setInterval(() => {
    const now = Date.now();
    for (const [code, room] of rooms.entries()) {
      if (now - room.updatedAt > ROOM_TTL_MS) {
        if (room.botTimer) clearTimeout(room.botTimer);
        rooms.delete(code);
      }
    }
  }, 5 * 60 * 1000);

  wss.on('connection', (ws) => {
    clientSockets.set(ws, { clientId: '', roomCode: null });

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = msg.type;
      const clientId = typeof msg.clientId === 'string' ? msg.clientId.trim() : '';

      if (type === 'ping') {
        sendJson(ws, { type: 'pong' });
        return;
      }

      if (!clientId) {
        sendJson(ws, { type: 'room_error', message: 'شناسه کاربر نامعتبر است.' });
        return;
      }

      const socketMeta = clientSockets.get(ws);
      if (socketMeta) {
        socketMeta.clientId = clientId;
      }

      if (type === 'room_create') {
        const gameType: OnlineGameType = msg.gameType === 'snakes' ? 'snakes' : 'ludo';
        const allowedVariants: OnlineVariant[] = ['2p', '3p', '4p', '6p', 'team_2v2'];
        const variant: OnlineVariant = allowedVariants.includes(msg.variant as OnlineVariant)
          ? (msg.variant as OnlineVariant)
          : '4p';
        const isQuick = Boolean(msg.isQuick);
        const playerName = sanitizeName(msg.playerName, 'میزبان');

        // Leave any previous waiting room
        if (socketMeta?.roomCode) {
          const prev = rooms.get(socketMeta.roomCode);
          if (prev && prev.status === 'waiting') {
            const prevSeat = prev.seats.find((s) => s.clientId === clientId);
            if (prevSeat) {
              prevSeat.clientId = null;
              prevSeat.connected = false;
              prevSeat.name = `جایگاه ${prevSeat.seatIndex + 1}`;
            }
          }
        }

        const seatConfigs = getSeatConfigs(gameType, variant);
        const code = generateRoomCode();
        const seats: SeatState[] = seatConfigs.map((cfg, idx) => ({
          seatIndex: idx,
          clientId: idx === 0 ? clientId : null,
          name: idx === 0 ? playerName : `در انتظار بازیکن ${idx + 1}`,
          color: cfg.color,
          isAI: false,
          connected: idx === 0,
          team: cfg.team,
          pieces: makePieces(cfg.color),
          captures: 0,
          rolledSixes: 0,
          totalMoves: 0,
          position: gameType === 'snakes' ? 0 : 1,
        }));

        const room: Room = {
          code,
          gameType,
          variant,
          isQuick,
          maxPlayers: seatConfigs.length,
          hostClientId: clientId,
          status: 'waiting',
          phase: 'ROLL_DICE',
          seats,
          currentTurnIndex: 0,
          diceValue: 1,
          consecutiveSixes: 0,
          movablePieceIds: [],
          winnerIndex: null,
          lastEvent: null,
          updatedAt: Date.now(),
        };

        rooms.set(code, room);
        if (socketMeta) socketMeta.roomCode = code;
        broadcastRoom(room);
        return;
      }

      if (type === 'room_join' || type === 'room_reconnect') {
        const code = typeof msg.code === 'string' ? msg.code.trim() : '';
        const room = rooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'room_error', message: 'اتاقی با این کد پیدا نشد یا منقضی شده است.' });
          return;
        }

        const existingSeat = room.seats.find((s) => s.clientId === clientId);
        if (existingSeat) {
          existingSeat.connected = true;
          if (type === 'room_join' && typeof msg.playerName === 'string' && msg.playerName.trim()) {
            existingSeat.name = sanitizeName(msg.playerName, existingSeat.name);
          }
          if (socketMeta) socketMeta.roomCode = code;
          broadcastRoom(room);
          return;
        }

        if (room.status !== 'waiting') {
          sendJson(ws, { type: 'room_error', message: 'بازی این اتاق قبلاً شروع شده است.' });
          return;
        }

        const openSeat = room.seats.find((s) => s.clientId === null && !s.isAI);
        if (!openSeat) {
          sendJson(ws, { type: 'room_error', message: 'ظرفیت این اتاق تکمیل شده است.' });
          return;
        }

        openSeat.clientId = clientId;
        openSeat.connected = true;
        openSeat.name = sanitizeName(msg.playerName, `بازیکن ${openSeat.seatIndex + 1}`);
        if (socketMeta) socketMeta.roomCode = code;
        broadcastRoom(room);
        return;
      }

      if (type === 'room_leave') {
        const code = typeof msg.code === 'string' ? msg.code.trim() : socketMeta?.roomCode || '';
        const room = rooms.get(code);
        if (socketMeta) socketMeta.roomCode = null;
        if (room) {
          const seat = room.seats.find((s) => s.clientId === clientId);
          if (seat) {
            if (room.status === 'waiting') {
              seat.clientId = null;
              seat.connected = false;
              seat.name = `در انتظار بازیکن ${seat.seatIndex + 1}`;
              const nextHuman = room.seats.find((s) => s.clientId !== null);
              if (!nextHuman) {
                rooms.delete(code);
              } else {
                if (room.hostClientId === clientId) {
                  room.hostClientId = nextHuman.clientId!;
                }
                broadcastRoom(room);
              }
            } else {
              seat.connected = false;
              broadcastRoom(room);
            }
          }
        }
        sendJson(ws, { type: 'room_left' });
        return;
      }

      if (type === 'room_start') {
        const code = typeof msg.code === 'string' ? msg.code.trim() : '';
        const room = rooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'room_error', message: 'اتاق یافت نشد.' });
          return;
        }
        if (room.hostClientId !== clientId) {
          sendJson(ws, { type: 'room_error', message: 'فقط سازنده اتاق می‌تواند بازی را شروع کند.' });
          return;
        }
        if (room.status !== 'waiting') return;

        const fillWithBots = Boolean(msg.fillWithBots);
        const humanSeats = room.seats.filter((s) => s.clientId !== null);

        if (!fillWithBots && humanSeats.length < 2) {
          sendJson(ws, {
            type: 'room_error',
            message: 'حداقل ۲ بازیکن باید وارد اتاق شوند (یا گزینه تکمیل با ربات را فعال کنید).',
          });
          return;
        }

        if (fillWithBots) {
          let botNum = 1;
          room.seats = room.seats.map((s) => {
            if (s.clientId === null) {
              return {
                ...s,
                isAI: true,
                connected: true,
                name: `bot${botNum++}`,
              };
            }
            return s;
          });
        } else {
          // Trim empty seats when starting directly with joined friends
          room.seats = humanSeats.map((s, idx) => ({
            ...s,
            seatIndex: idx,
          }));
          room.maxPlayers = room.seats.length;
        }

        room.status = 'playing';
        room.phase = 'ROLL_DICE';
        room.currentTurnIndex = 0;
        room.diceValue = 1;
        room.consecutiveSixes = 0;
        room.movablePieceIds = [];
        room.winnerIndex = null;
        room.lastEvent = {
          id: `evt-start-${Date.now()}`,
          type: 'start',
          actorIndex: 0,
          diceValue: 1,
          at: Date.now(),
        };

        broadcastRoom(room);
        scheduleBotIfNeeded(room);
        return;
      }

      if (type === 'game_roll') {
        const code = typeof msg.code === 'string' ? msg.code.trim() : '';
        const room = rooms.get(code);
        if (!room || room.status !== 'playing' || room.phase !== 'ROLL_DICE') return;
        const active = room.seats[room.currentTurnIndex];
        if (!active || active.isAI || active.clientId !== clientId) return;
        executeRoll(room);
        return;
      }

      if (type === 'game_select_piece') {
        const code = typeof msg.code === 'string' ? msg.code.trim() : '';
        const pieceId = typeof msg.pieceId === 'number' ? msg.pieceId : -1;
        const room = rooms.get(code);
        if (!room || room.status !== 'playing' || room.phase !== 'SELECT_PIECE') return;
        const active = room.seats[room.currentTurnIndex];
        if (!active || active.isAI || active.clientId !== clientId) return;
        executeSelectPiece(room, pieceId);
      }
    });

    ws.on('close', () => {
      const meta = clientSockets.get(ws);
      clientSockets.delete(ws);
      if (!meta || !meta.roomCode || !meta.clientId) return;

      const room = rooms.get(meta.roomCode);
      if (!room) return;

      // Only mark disconnected if user doesn't have another active socket for this clientId
      const stillConnected = Array.from(clientSockets.values()).some(
        (m) => m.clientId === meta.clientId && m.roomCode === meta.roomCode
      );
      if (stillConnected) return;

      const seat = room.seats.find((s) => s.clientId === meta.clientId);
      if (seat) {
        seat.connected = false;
        broadcastRoom(room);
      }
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
