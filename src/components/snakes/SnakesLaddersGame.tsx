import React, { useState, useEffect, useCallback } from 'react';
import { Volume2, VolumeX, Music, Menu, X, Home, Trophy, LayoutGrid } from 'lucide-react';
import { PlayerColor } from '../../types/game';
import { COLOR_CONFIG, toPersianDigits } from '../../utils/boardLogic';
import { soundManager } from '../../utils/audio';
import { PinPiece } from '../PinPiece';
import { Dice } from '../Dice';
import { SnakesMatchConfig } from './SnakesModeModal';

interface SnakesPlayer {
  id: string;
  name: string;
  color: PlayerColor;
  isAI: boolean;
  position: number; // 0 = locked (needs 1 to unlock), 1 .. 100
}

interface SnakesLaddersGameProps {
  config: SnakesMatchConfig;
  soundEnabled: boolean;
  musicEnabled: boolean;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onGoSnakesHome: () => void;
  onSwitchToLudo: () => void;
  onMatchWin: (winnerName: string, winnerColor: PlayerColor, winnerIsHuman: boolean, rewardCoins: number) => void;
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

const PLAYER_COLORS_ORDER: PlayerColor[] = ['blue', 'red', 'green', 'yellow', 'orange', 'purple'];

// Map tile 0 (locked gate) or 1..100 to SVG center coordinates in 0..500 viewBox
function getTileCenter(tile: number): { x: number; y: number } {
  if (tile <= 0) {
    return { x: 18, y: 484 };
  }
  const zeroIdx = Math.max(0, Math.min(99, tile - 1));
  const rowFromBottom = Math.floor(zeroIdx / 10); // 0..9
  const colInRow = zeroIdx % 10;
  const col = rowFromBottom % 2 === 0 ? colInRow : 9 - colInRow;
  const rowFromTop = 9 - rowFromBottom;
  return {
    x: col * 50 + 25,
    y: rowFromTop * 50 + 25,
  };
}

function buildSnakesPlayers(config: SnakesMatchConfig): SnakesPlayer[] {
  const list: SnakesPlayer[] = [];
  for (let i = 0; i < config.playerCount; i++) {
    const color = PLAYER_COLORS_ORDER[i];
    if (config.withBots) {
      list.push({
        id: `sl-${i}`,
        name: i === 0 ? 'شما' : `bot${i}`,
        color,
        isAI: i !== 0,
        position: 0,
      });
    } else {
      list.push({
        id: `sl-${i}`,
        name: `Player ${i + 1}`,
        color,
        isAI: false,
        position: 0,
      });
    }
  }
  return list;
}

export const SnakesLaddersGame: React.FC<SnakesLaddersGameProps> = ({
  config,
  soundEnabled,
  musicEnabled,
  onToggleSound,
  onToggleMusic,
  onGoSnakesHome,
  onSwitchToLudo,
  onMatchWin,
}) => {
  const [players, setPlayers] = useState<SnakesPlayer[]>(() => buildSnakesPlayers(config));
  const [turnIndex, setTurnIndex] = useState(0);
  const [diceValue, setDiceValue] = useState(1);
  const [isRolling, setIsRolling] = useState(false);
  const [isMoving, setIsMoving] = useState(false);
  const [winner, setWinner] = useState<SnakesPlayer | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const activePlayer = players[turnIndex] || players[0];

  const handleRestart = () => {
    soundManager.playClick();
    setPlayers(buildSnakesPlayers(config));
    setTurnIndex(0);
    setDiceValue(1);
    setIsRolling(false);
    setIsMoving(false);
    setWinner(null);
    setIsMenuOpen(false);
  };

  const executeMove = useCallback(
    async (roll: number, playerIdx: number, currentPlayers: SnakesPlayer[]) => {
      setIsMoving(true);
      const mover = currentPlayers[playerIdx];

      // Locked at start: ONLY rolling 1 unlocks onto tile 1 (not 6!)
      if (mover.position === 0) {
        if (roll === 1) {
          soundManager.playSafe();
          setPlayers((prev) =>
            prev.map((p, i) => (i === playerIdx ? { ...p, position: 1 } : p))
          );
          await new Promise((r) => setTimeout(r, 320));
        } else {
          await new Promise((r) => setTimeout(r, 260));
        }
        setIsMoving(false);
        setTurnIndex((playerIdx + 1) % currentPlayers.length);
        return;
      }

      let target = mover.position + roll;

      if (target > 100) {
        // Exact roll needed to reach 100; turn always passes (no extra roll on 6)
        setIsMoving(false);
        setTurnIndex((playerIdx + 1) % currentPlayers.length);
        return;
      }

      // Hop step-by-step
      for (let pos = mover.position + 1; pos <= target; pos++) {
        soundManager.playPieceStep();
        setPlayers((prev) =>
          prev.map((p, i) => (i === playerIdx ? { ...p, position: pos } : p))
        );
        await new Promise((r) => setTimeout(r, 220));
      }

      // Check Ladder or Snake
      const ladder = LADDERS.find((l) => l.from === target);
      const snake = SNAKES.find((s) => s.from === target);

      if (ladder) {
        soundManager.playSafe();
        await new Promise((r) => setTimeout(r, 350));
        target = ladder.to;
        setPlayers((prev) =>
          prev.map((p, i) => (i === playerIdx ? { ...p, position: target } : p))
        );
        await new Promise((r) => setTimeout(r, 450));
      } else if (snake) {
        soundManager.playCapture();
        await new Promise((r) => setTimeout(r, 350));
        target = snake.to;
        setPlayers((prev) =>
          prev.map((p, i) => (i === playerIdx ? { ...p, position: target } : p))
        );
        await new Promise((r) => setTimeout(r, 450));
      }

      setIsMoving(false);

      if (target === 100) {
        const winPlayer = { ...mover, position: 100 };
        soundManager.playWinFanfare();
        setWinner(winPlayer);
        onMatchWin(winPlayer.name, winPlayer.color, !winPlayer.isAI, config.rewardCoins);
        return;
      }

      // In Snakes & Ladders, turn always passes after rolling (no bonus roll on 6)
      setTurnIndex((playerIdx + 1) % currentPlayers.length);
    },
    [config.rewardCoins, onMatchWin]
  );

  const handleRollDice = useCallback(() => {
    if (isRolling || isMoving || winner || !activePlayer) return;
    soundManager.playDiceRoll();
    setIsRolling(true);

    let ticks = 0;
    const interval = setInterval(() => {
      setDiceValue(Math.floor(Math.random() * 6) + 1);
      ticks++;
      if (ticks > 6) {
        clearInterval(interval);
        const finalRoll = Math.floor(Math.random() * 6) + 1;
        setDiceValue(finalRoll);
        setIsRolling(false);
        if (finalRoll === 6) {
          soundManager.playSix();
        }
        executeMove(finalRoll, turnIndex, players);
      }
    }, 75);
  }, [isRolling, isMoving, winner, activePlayer, turnIndex, players, executeMove]);

  // Bot turn automation
  useEffect(() => {
    if (!activePlayer || winner || isRolling || isMoving) return;
    if (activePlayer.isAI) {
      const timer = setTimeout(() => {
        handleRollDice();
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [activePlayer, winner, isRolling, isMoving, handleRollDice]);

  // Build 10x10 serpentine grid cells top-left (100) to bottom-left (1)
  const cells: number[] = [];
  for (let row = 9; row >= 0; row--) {
    const isEven = row % 2 === 0;
    for (let col = 0; col < 10; col++) {
      cells.push(isEven ? row * 10 + col + 1 : row * 10 + (10 - col));
    }
  }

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
            title={soundEnabled ? 'قطع صدا' : 'وصل صدا'}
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
        {/* 10x10 Board Container */}
        <div className="relative w-full aspect-square rounded-2xl border-[4px] border-[#FFD200] bg-[#fff8e7] shadow-2xl overflow-hidden">
          {/* Grid Tiles */}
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

          {/* SVG Ladders & Snakes Overlay */}
          <svg
            viewBox="0 0 500 500"
            className="absolute inset-0 w-full h-full pointer-events-none"
          >
            {/* Ladders */}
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
                  <line
                    x1={start.x + nx}
                    y1={start.y + ny}
                    x2={end.x + nx}
                    y2={end.y + ny}
                    stroke="#92400E"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                  <line
                    x1={start.x - nx}
                    y1={start.y - ny}
                    x2={end.x - nx}
                    y2={end.y - ny}
                    stroke="#92400E"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                  {Array.from({ length: steps - 1 }, (_, s) => {
                    const t = (s + 1) / steps;
                    const rx = start.x + dx * t;
                    const ry = start.y + dy * t;
                    return (
                      <line
                        key={s}
                        x1={rx + nx}
                        y1={ry + ny}
                        x2={rx - nx}
                        y2={ry - ny}
                        stroke="#D97706"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                    );
                  })}
                </g>
              );
            })}

            {/* Snakes */}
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
                  <path
                    d={`M ${head.x} ${head.y} Q ${cx1} ${cy1} ${mx} ${my} Q ${cx2} ${cy2} ${tail.x} ${tail.y}`}
                    fill="none"
                    stroke="#0F172A"
                    strokeWidth="10"
                    strokeLinecap="round"
                  />
                  <path
                    d={`M ${head.x} ${head.y} Q ${cx1} ${cy1} ${mx} ${my} Q ${cx2} ${cy2} ${tail.x} ${tail.y}`}
                    fill="none"
                    stroke={s.color}
                    strokeWidth="7"
                    strokeLinecap="round"
                  />
                  {/* Snake Head */}
                  <circle cx={head.x} cy={head.y} r="8" fill={s.color} stroke="#0F172A" strokeWidth="2" />
                  <circle cx={head.x - 2.5} cy={head.y - 2} r="1.5" fill="#FFFFFF" />
                  <circle cx={head.x + 2.5} cy={head.y - 2} r="1.5" fill="#FFFFFF" />
                </g>
              );
            })}
          </svg>

          {/* Player Pins on Board */}
          {players.map((p, idx) => {
            const center = getTileCenter(p.position);
            const sameTilePlayers = players.filter((op) => op.position === p.position);
            const posIndex = sameTilePlayers.findIndex((op) => op.id === p.id);
            const offset =
              sameTilePlayers.length > 1
                ? (posIndex - (sameTilePlayers.length - 1) / 2) * 8
                : 0;

            return (
              <div
                key={`sl-pin-${p.id}`}
                style={{
                  left: `${(center.x / 500) * 100}%`,
                  top: `${(center.y / 500) * 100}%`,
                  transform: `translate(-50%, -82%) translate(${offset}px, 0px)`,
                  zIndex: activePlayer.id === p.id ? 40 : 20 + idx,
                }}
                className="absolute transition-all duration-200 ease-out pointer-events-none"
              >
                <PinPiece
                  color={p.color}
                  isMovable={activePlayer.id === p.id && !isMoving}
                  scale={sameTilePlayers.length > 1 ? 0.68 : 0.84}
                />
              </div>
            );
          })}
        </div>

        {/* Active Player Dice Dock (Clean visual control matching Ludo aesthetic, zero turn text banners) */}
        <div className="w-full mt-3 flex items-center justify-between px-1 gap-2">
          {/* Active Player Roster Badges */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {players.map((p) => {
              const isTurn = p.id === activePlayer.id;
              const cfg = COLOR_CONFIG[p.color];
              return (
                <div
                  key={`roster-${p.id}`}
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
                  <span className="text-[11px] font-black text-white">{p.name}</span>
                  {p.position === 0 && (
                    <span className="text-[10px]" title="قفل (برای ورود تاس ۱ بیاورید)">
                      🔒
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Interactive Dice Box */}
          <div
            onClick={() => {
              if (!activePlayer.isAI && !isRolling && !isMoving && !winner) {
                handleRollDice();
              }
            }}
            className={`p-2 rounded-2xl border-[3px] border-[#FFD200] bg-gradient-to-b from-[#0d595d] to-[#083538] shadow-xl flex items-center gap-2 shrink-0 ${
              !activePlayer.isAI && !isRolling && !isMoving && !winner
                ? 'cursor-pointer hover:scale-105 active:scale-95'
                : 'opacity-90'
            }`}
          >
            <PinPiece color={activePlayer.color} scale={0.62} />
            <div className="w-12 h-12 rounded-xl bg-gradient-to-b from-[#f8e5e5] to-[#ebd4d4] border-2 border-[#d9b8b8] flex items-center justify-center">
              <Dice
                value={diceValue}
                isRolling={isRolling}
                canRoll={!activePlayer.isAI && !isRolling && !isMoving && !winner}
                onRoll={handleRollDice}
                size="sm"
              />
            </div>
          </div>
        </div>
      </main>

      {/* Menu Drawer */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-sm bg-gradient-to-b from-[#0f5c61] to-[#083336] border-2 border-[#FFD200] rounded-3xl p-5 shadow-2xl text-white">
            <div className="flex items-center justify-between pb-3 border-b border-white/15">
              <h2 className="text-lg font-black text-[#FFD200]">منوی مار و پله</h2>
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
                  onGoSnakesHome();
                }}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#FFD200] to-amber-400 font-black text-slate-950 flex items-center justify-center gap-2 shadow-lg cursor-pointer"
              >
                <Home className="w-5 h-5" />
                <span>خانه (مار و پله)</span>
              </button>

              <button
                onClick={() => {
                  soundManager.playClick();
                  setIsMenuOpen(false);
                  onSwitchToLudo();
                }}
                className="w-full py-3 px-4 rounded-xl bg-black/35 hover:bg-black/50 font-bold flex items-center justify-center gap-2 text-white border border-white/20 cursor-pointer"
              >
                <LayoutGrid className="w-5 h-5 text-sky-400" />
                <span>بخش منچ (LUDO)</span>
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

      {/* Victory Overlay */}
      {winner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-sm bg-gradient-to-b from-[#0f5c61] to-[#083336] border-[3px] border-[#FFD200] rounded-3xl p-6 text-center text-white shadow-2xl space-y-4">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-[#FFD200] text-slate-950 flex items-center justify-center shadow-xl">
              <Trophy className="w-9 h-9" />
            </div>
            <h2 className="text-2xl font-black text-white">برنده: {winner.name}</h2>
            <p className="text-xs text-emerald-200">
              {config.withBots && !winner.isAI && config.rewardCoins > 0
                ? `تبریک! ${toPersianDigits(config.rewardCoins)} سکه بابت پیروزی مقابل ربات به کیف پول شما اضافه شد.`
                : !config.withBots
                ? 'بازی دوستانه به پایان رسید! (جایزه فقط در بازی با ربات تعلق می‌گیرد)'
                : 'می‌توانید دوباره شانس خود را امتحان کنید!'}
            </p>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={handleRestart}
                className="py-3 rounded-xl bg-[#FFD200] text-slate-950 font-black text-sm cursor-pointer"
              >
                بازی مجدد
              </button>
              <button
                onClick={onGoSnakesHome}
                className="py-3 rounded-xl bg-black/40 border border-white/20 text-white font-bold text-sm cursor-pointer"
              >
                خانه
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
