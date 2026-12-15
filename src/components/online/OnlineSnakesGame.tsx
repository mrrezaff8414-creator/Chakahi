import React, { useState, useEffect, useRef } from 'react';
import { Volume2, VolumeX, Music, Menu, X, Home, Trophy, Wifi, WifiOff } from 'lucide-react';
import type { OnlineRoomState } from '../../types/online';
import { COLOR_CONFIG } from '../../utils/boardLogic';
import { soundManager } from '../../utils/audio';
import { PinPiece } from '../PinPiece';
import { Dice } from '../Dice';

interface OnlineSnakesGameProps {
  room: OnlineRoomState;
  clientId: string;
  wsStatus: 'connecting' | 'open' | 'closed';
  soundEnabled: boolean;
  musicEnabled: boolean;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onRollDice: () => void;
  onLeaveRoom: () => void;
}

const LADDERS: { from: number; to: number }[] = [
  { from: 4, to: 25 },
  { from: 13, to: 46 },
  { from: 33, to: 49 },
  { from: 42, to: 63 },
  { from: 50, to: 69 },
  { from: 62, to: 81 },
  { from: 74, to: 92 },
];

const SNAKES: { from: number; to: number; color: string }[] = [
  { from: 27, to: 5, color: '#16A34A' },
  { from: 40, to: 3, color: '#9333EA' },
  { from: 43, to: 18, color: '#EA580C' },
  { from: 54, to: 31, color: '#DC2626' },
  { from: 66, to: 45, color: '#0284C7' },
  { from: 76, to: 58, color: '#15803D' },
  { from: 89, to: 53, color: '#B91C1C' },
  { from: 99, to: 41, color: '#7E22CE' },
];

function getTileCenter(tile: number): { x: number; y: number } {
  if (tile <= 0) {
    return { x: 18, y: 484 };
  }
  const zeroIdx = Math.max(0, Math.min(99, tile - 1));
  const rowFromBottom = Math.floor(zeroIdx / 10);
  const colInRow = zeroIdx % 10;
  const col = rowFromBottom % 2 === 0 ? colInRow : 9 - colInRow;
  const rowFromTop = 9 - rowFromBottom;
  return {
    x: col * 50 + 25,
    y: rowFromTop * 50 + 25,
  };
}

export const OnlineSnakesGame: React.FC<OnlineSnakesGameProps> = ({
  room,
  clientId,
  wsStatus,
  soundEnabled,
  musicEnabled,
  onToggleSound,
  onToggleMusic,
  onRollDice,
  onLeaveRoom,
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isRollingAnim, setIsRollingAnim] = useState(false);
  const [displayDice, setDisplayDice] = useState(room.diceValue || 1);
  const [visualPositions, setVisualPositions] = useState<number[]>(() =>
    room.seats.map((s) => s.position)
  );
  const lastHandledEventIdRef = useRef<string | null>(null);

  const activeSeat = room.seats[room.currentTurnIndex] || room.seats[0];
  const isMyTurn = Boolean(activeSeat && !activeSeat.isAI && activeSeat.clientId === clientId);

  useEffect(() => {
    const evt = room.lastEvent;
    if (!evt || evt.id === lastHandledEventIdRef.current) {
      setVisualPositions(room.seats.map((s) => s.position));
      return;
    }
    lastHandledEventIdRef.current = evt.id;

    if (evt.type !== 'snakes_move') {
      setVisualPositions(room.seats.map((s) => s.position));
      return;
    }

    let cancelled = false;
    const runAnimation = async () => {
      soundManager.playDiceRoll();
      setIsRollingAnim(true);

      for (let t = 0; t < 6; t++) {
        if (cancelled) return;
        setDisplayDice(Math.floor(Math.random() * 6) + 1);
        await new Promise((r) => setTimeout(r, 65));
      }
      if (cancelled) return;

      setDisplayDice(evt.diceValue);
      setIsRollingAnim(false);
      if (evt.diceValue === 6) {
        soundManager.playSix();
      }

      const actorIdx = evt.actorIndex;
      const fromPos = evt.fromPos ?? 0;
      const stepPos = evt.stepPos ?? fromPos;
      const finalPos = evt.finalPos ?? stepPos;

      if (fromPos === 0) {
        if (finalPos === 1) {
          soundManager.playSafe();
          setVisualPositions((prev) => prev.map((v, i) => (i === actorIdx ? 1 : v)));
        }
        return;
      }

      for (let pos = fromPos + 1; pos <= stepPos; pos++) {
        if (cancelled) return;
        soundManager.playPieceStep();
        setVisualPositions((prev) => prev.map((v, i) => (i === actorIdx ? pos : v)));
        await new Promise((r) => setTimeout(r, 200));
      }

      if (evt.viaSpecial === 'ladder') {
        soundManager.playSafe();
        await new Promise((r) => setTimeout(r, 320));
        if (cancelled) return;
        setVisualPositions((prev) => prev.map((v, i) => (i === actorIdx ? finalPos : v)));
      } else if (evt.viaSpecial === 'snake') {
        soundManager.playCapture();
        await new Promise((r) => setTimeout(r, 320));
        if (cancelled) return;
        setVisualPositions((prev) => prev.map((v, i) => (i === actorIdx ? finalPos : v)));
      }

      if (finalPos === 100) {
        soundManager.playWinFanfare();
      }
    };

    runAnimation();
    return () => {
      cancelled = true;
    };
  }, [room.lastEvent, room.seats]);

  const cells: number[] = [];
  for (let row = 9; row >= 0; row--) {
    const isEven = row % 2 === 0;
    for (let col = 0; col < 10; col++) {
      cells.push(isEven ? row * 10 + col + 1 : row * 10 + (10 - col));
    }
  }

  const winnerSeat =
    room.status === 'finished' && room.winnerIndex !== null
      ? room.seats[room.winnerIndex] || null
      : null;

  return (
    <div className="relative min-h-screen w-full snakes-screen-bg flex flex-col justify-between items-center py-2 px-1 overflow-x-hidden select-none">
      {/* Top Bar */}
      <header className="w-full max-w-[540px] flex items-center justify-between px-1.5 pt-1 pb-1 z-40">
        <button
          onClick={() => setIsMenuOpen(true)}
          aria-label="منوی بازی"
          className="p-2 rounded-xl bg-black/45 border border-[#FFD200]/50 text-[#FFD200] hover:bg-black/65 shadow-lg active:scale-95 cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-black/50 border border-white/20 text-[11px] font-black text-white shadow">
          {wsStatus === 'open' ? (
            <Wifi className="w-3.5 h-3.5 text-emerald-400" />
          ) : (
            <WifiOff className="w-3.5 h-3.5 text-rose-400" />
          )}
          <span className="text-[#FFD200] font-mono tracking-wider">{room.code}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={onToggleMusic}
            title={musicEnabled ? 'قطع موسیقی' : 'پخش موسیقی'}
            className={`p-2 rounded-xl bg-black/45 border text-white hover:bg-black/65 shadow-lg active:scale-95 cursor-pointer ${
              musicEnabled ? 'border-emerald-400/60' : 'border-white/20'
            }`}
          >
            <Music className={`w-5 h-5 ${musicEnabled ? 'text-emerald-400' : 'text-slate-400'}`} />
          </button>

          <button
            onClick={onToggleSound}
            className="p-2 rounded-xl bg-black/45 border border-white/20 text-white hover:bg-black/65 shadow-lg active:scale-95 cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="w-5 h-5 text-emerald-400" />
            ) : (
              <VolumeX className="w-5 h-5 text-slate-400" />
            )}
          </button>
        </div>
      </header>

      {/* Main Arena */}
      <main className="w-full max-w-[540px] flex flex-col items-center justify-center flex-1 my-auto px-0.5">
        <div className="relative w-full aspect-square rounded-2xl border-[4px] border-[#FFD200] bg-[#fff8e7] shadow-2xl overflow-hidden">
          <div dir="ltr" className="w-full h-full grid grid-cols-10 grid-rows-10">
            {cells.map((num, idx) => {
              const row = Math.floor(idx / 10);
              const col = idx % 10;
              const isAlt = (row + col) % 2 === 0;
              const isLadderStart = LADDERS.some((l) => l.from === num);
              const isSnakeHead = SNAKES.some((s) => s.from === num);

              return (
                <div
                  key={num}
                  className={`relative border border-amber-900/20 flex items-start justify-start p-0.5 sm:p-1 ${
                    num === 100
                      ? 'bg-[#FFD200]'
                      : num === 1
                      ? 'bg-emerald-200'
                      : isLadderStart
                      ? 'bg-emerald-100'
                      : isSnakeHead
                      ? 'bg-rose-100'
                      : isAlt
                      ? 'bg-[#f8e7c9]'
                      : 'bg-[#fffaf0]'
                  }`}
                >
                  <span className="text-[9px] sm:text-[11px] font-black text-slate-800/80 leading-none select-none">
                    {num}
                  </span>
                  {num === 100 && (
                    <span className="absolute inset-0 flex items-center justify-center text-sm sm:text-lg">
                      👑
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <svg viewBox="0 0 500 500" className="absolute inset-0 w-full h-full pointer-events-none">
            {LADDERS.map((l, idx) => {
              const start = getTileCenter(l.from);
              const end = getTileCenter(l.to);
              const dx = end.x - start.x;
              const dy = end.y - start.y;
              const len = Math.hypot(dx, dy);
              const nx = (-dy / len) * 7;
              const ny = (dx / len) * 7;
              const steps = Math.max(4, Math.floor(len / 22));

              return (
                <g key={`lad-${idx}`} opacity={0.92}>
                  <line x1={start.x + nx} y1={start.y + ny} x2={end.x + nx} y2={end.y + ny} stroke="#92400E" strokeWidth="4.5" strokeLinecap="round" />
                  <line x1={start.x - nx} y1={start.y - ny} x2={end.x - nx} y2={end.y - ny} stroke="#92400E" strokeWidth="4.5" strokeLinecap="round" />
                  {Array.from({ length: steps - 1 }, (_, s) => {
                    const t = (s + 1) / steps;
                    const rx = start.x + dx * t;
                    const ry = start.y + dy * t;
                    return <line key={s} x1={rx + nx} y1={ry + ny} x2={rx - nx} y2={ry - ny} stroke="#D97706" strokeWidth="3" strokeLinecap="round" />;
                  })}
                </g>
              );
            })}

            {SNAKES.map((s, idx) => {
              const head = getTileCenter(s.from);
              const tail = getTileCenter(s.to);
              const mx = (head.x + tail.x) / 2;
              const my = (head.y + tail.y) / 2;
              const dx = tail.x - head.x;
              const dy = tail.y - head.y;
              const len = Math.hypot(dx, dy) || 1;
              const curve = 26;
              const cx1 = (head.x + mx) / 2 + (-dy / len) * curve;
              const cy1 = (head.y + my) / 2 + (dx / len) * curve;
              const cx2 = (mx + tail.x) / 2 - (-dy / len) * curve;
              const cy2 = (my + tail.y) / 2 - (dx / len) * curve;

              return (
                <g key={`snk-${idx}`} opacity={0.92}>
                  <path d={`M ${head.x} ${head.y} Q ${cx1} ${cy1} ${mx} ${my} Q ${cx2} ${cy2} ${tail.x} ${tail.y}`} fill="none" stroke="#0F172A" strokeWidth="10" strokeLinecap="round" />
                  <path d={`M ${head.x} ${head.y} Q ${cx1} ${cy1} ${mx} ${my} Q ${cx2} ${cy2} ${tail.x} ${tail.y}`} fill="none" stroke={s.color} strokeWidth="7" strokeLinecap="round" />
                  <circle cx={head.x} cy={head.y} r="8" fill={s.color} stroke="#0F172A" strokeWidth="2" />
                  <circle cx={head.x - 2.5} cy={head.y - 2} r="1.5" fill="#FFFFFF" />
                  <circle cx={head.x + 2.5} cy={head.y - 2} r="1.5" fill="#FFFFFF" />
                </g>
              );
            })}
          </svg>

          {room.seats.map((seat, idx) => {
            const pos = visualPositions[idx] ?? seat.position;
            const center = getTileCenter(pos);
            const sameTile = room.seats.filter((_, j) => (visualPositions[j] ?? room.seats[j].position) === pos);
            const posIndex = sameTile.findIndex((op) => op.seatIndex === seat.seatIndex);
            const offset = sameTile.length > 1 ? (posIndex - (sameTile.length - 1) / 2) * 8 : 0;

            return (
              <div
                key={`osl-pin-${seat.seatIndex}`}
                style={{
                  left: `${(center.x / 500) * 100}%`,
                  top: `${(center.y / 500) * 100}%`,
                  transform: `translate(-50%, -82%) translate(${offset}px, 0px)`,
                  zIndex: activeSeat.seatIndex === seat.seatIndex ? 40 : 20 + idx,
                }}
                className="absolute transition-all duration-200 ease-out pointer-events-none"
              >
                <PinPiece
                  color={seat.color}
                  isMovable={activeSeat.seatIndex === seat.seatIndex && !isRollingAnim}
                  scale={sameTile.length > 1 ? 0.68 : 0.84}
                />
              </div>
            );
          })}
        </div>

        {/* Bottom Roster & Dice Control */}
        <div className="w-full mt-3 flex items-center justify-between px-1 gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            {room.seats.map((seat, idx) => {
              const isTurn = seat.seatIndex === activeSeat.seatIndex;
              const cfg = COLOR_CONFIG[seat.color];
              const currentPos = visualPositions[idx] ?? seat.position;
              return (
                <div
                  key={`o-roster-${seat.seatIndex}`}
                  className={`px-2 py-1 rounded-xl border-2 flex items-center gap-1.5 transition-all ${
                    isTurn
                      ? 'bg-[#0c595d] border-[#FFD200] scale-105 shadow-lg'
                      : 'bg-black/35 border-white/15 opacity-65'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full border border-white"
                    style={{ backgroundColor: cfg.bgHex }}
                  />
                  <span className="text-[11px] font-black text-white">
                    {seat.clientId === clientId ? `${seat.name} (شما)` : seat.name}
                  </span>
                  {currentPos === 0 && (
                    <span className="text-[10px]" title="قفل (برای ورود تاس ۱ بیاورید)">
                      🔒
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <div
            onClick={() => {
              if (isMyTurn && room.status === 'playing' && !isRollingAnim) {
                onRollDice();
              }
            }}
            className={`p-2 rounded-2xl border-[3px] border-[#FFD200] bg-gradient-to-b from-[#0d595d] to-[#083538] shadow-xl flex items-center gap-2 shrink-0 ${
              isMyTurn && room.status === 'playing' && !isRollingAnim
                ? 'cursor-pointer hover:scale-105 active:scale-95'
                : 'opacity-80'
            }`}
          >
            <PinPiece color={activeSeat.color} scale={0.62} />
            <div className="w-12 h-12 rounded-xl bg-gradient-to-b from-[#f8e5e5] to-[#ebd4d4] border-2 border-[#d9b8b8] flex items-center justify-center">
              <Dice
                value={displayDice}
                isRolling={isRollingAnim}
                canRoll={isMyTurn && room.status === 'playing' && !isRollingAnim}
                onRoll={onRollDice}
                size="sm"
              />
            </div>
          </div>
        </div>
      </main>

      {isMenuOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-sm bg-gradient-to-b from-[#0f5c61] to-[#083336] border-2 border-[#FFD200] rounded-3xl p-5 shadow-2xl text-white">
            <div className="flex items-center justify-between pb-3 border-b border-white/15">
              <h2 className="text-lg font-black text-[#FFD200]">اتاق آنلاین مار و پله ({room.code})</h2>
              <button
                onClick={() => setIsMenuOpen(false)}
                className="p-1 rounded-full text-slate-200 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              <button
                onClick={() => {
                  soundManager.playClick();
                  setIsMenuOpen(false);
                  onLeaveRoom();
                }}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#FFD200] to-amber-400 font-black text-slate-950 flex items-center justify-center gap-2 shadow-lg cursor-pointer"
              >
                <Home className="w-5 h-5" />
                <span>خروج به منوی اصلی</span>
              </button>

              <button
                onClick={() => setIsMenuOpen(false)}
                className="w-full py-2 rounded-xl bg-black/20 text-slate-300 text-xs font-medium cursor-pointer"
              >
                بازگشت به بازی
              </button>
            </div>
          </div>
        </div>
      )}

      {winnerSeat && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-sm bg-gradient-to-b from-[#0f5c61] to-[#083336] border-[3px] border-[#FFD200] rounded-3xl p-6 text-center text-white shadow-2xl space-y-4">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-[#FFD200] text-slate-950 flex items-center justify-center shadow-xl">
              <Trophy className="w-9 h-9" />
            </div>
            <h2 className="text-2xl font-black text-white">برنده: {winnerSeat.name}</h2>
            <p className="text-xs text-emerald-200">
              مسابقه آنلاین دوستانه به پایان رسید!
            </p>
            <button
              onClick={onLeaveRoom}
              className="w-full py-3 rounded-xl bg-[#FFD200] text-slate-950 font-black text-sm cursor-pointer"
            >
              بازگشت به خانه
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
