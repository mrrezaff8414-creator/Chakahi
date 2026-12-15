import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Volume2, VolumeX, Music, Menu, X, HelpCircle, Home, Wifi, WifiOff } from 'lucide-react';
import type { BoardTheme, PinStyle, Player, TurnPhase } from '../../types/game';
import type { OnlineRoomState } from '../../types/online';
import { GridCoord, getPieceCoord } from '../../utils/boardLogic';
import { GOAL_STEP_6P, getPieceCoord6P } from '../../utils/boardLogic6P';
import { soundManager } from '../../utils/audio';
import { Board } from '../Board';
import { Board6P } from '../Board6P';
import { PlayerCornerWidget } from '../PlayerCornerWidget';
import { VictoryModal } from '../VictoryModal';
import { RulesModal } from '../RulesModal';

interface OnlineLudoGameProps {
  room: OnlineRoomState;
  clientId: string;
  wsStatus: 'connecting' | 'open' | 'closed';
  soundEnabled: boolean;
  musicEnabled: boolean;
  animationSpeed: 'normal' | 'fast';
  autoMoveSinglePiece: boolean;
  pinStyle: PinStyle;
  boardTheme: BoardTheme;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onRollDice: () => void;
  onSelectPiece: (pieceId: number) => void;
  onLeaveRoom: () => void;
}

export const OnlineLudoGame: React.FC<OnlineLudoGameProps> = ({
  room,
  clientId,
  wsStatus,
  soundEnabled,
  musicEnabled,
  animationSpeed,
  autoMoveSinglePiece,
  pinStyle,
  boardTheme,
  onToggleSound,
  onToggleMusic,
  onRollDice,
  onSelectPiece,
  onLeaveRoom,
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const [isRollingAnim, setIsRollingAnim] = useState(false);
  const [displayDice, setDisplayDice] = useState<number>(room.diceValue || 1);
  const [tripleSixToast, setTripleSixToast] = useState(false);
  const [movingPieceId, setMovingPieceId] = useState<number | null>(null);
  const [movingStepPosition, setMovingStepPosition] = useState<GridCoord | null>(null);

  const lastHandledEventIdRef = useRef<string | null>(null);
  const is6PlayerMode = room.variant === '6p';
  const goalStep = is6PlayerMode ? GOAL_STEP_6P : 56;

  // Map server seats to standard Player[] objects
  const players: Player[] = useMemo(
    () =>
      room.seats.map((s) => ({
        id: `seat-${s.seatIndex}`,
        name: s.clientId === clientId ? `${s.name} (شما)` : s.name,
        color: s.color,
        isAI: s.isAI,
        team: s.team,
        difficulty: 'medium',
        pieces: s.pieces,
        stats: {
          captures: s.captures,
          rolledSixes: s.rolledSixes,
          totalMoves: s.totalMoves,
        },
      })),
    [room.seats, clientId]
  );

  const activeSeat = room.seats[room.currentTurnIndex] || room.seats[0];
  const activePlayer = players[room.currentTurnIndex] || players[0];
  const isMyTurn = Boolean(activeSeat && !activeSeat.isAI && activeSeat.clientId === clientId);

  // Sync display dice & play sound / step animation on incoming server event
  useEffect(() => {
    const evt = room.lastEvent;
    if (!evt || evt.id === lastHandledEventIdRef.current) return;
    lastHandledEventIdRef.current = evt.id;

    if (evt.type === 'start') {
      setDisplayDice(1);
      return;
    }

    if (evt.type === 'ludo_roll_pass') {
      soundManager.playDiceRoll();
      setIsRollingAnim(true);
      let ticks = 0;
      const timer = setInterval(() => {
        setDisplayDice(Math.floor(Math.random() * 6) + 1);
        ticks++;
        if (ticks >= 6) {
          clearInterval(timer);
          setDisplayDice(evt.diceValue);
          setIsRollingAnim(false);
          if (evt.tripleSixForfeit) {
            soundManager.playTripleSixForfeit();
            setTripleSixToast(true);
            setTimeout(() => setTripleSixToast(false), 1800);
          } else if (evt.diceValue === 6) {
            soundManager.playSix();
          }
        }
      }, 65);
      return () => clearInterval(timer);
    }

    if (evt.type === 'ludo_move' && typeof evt.pieceId === 'number') {
      const actor = room.seats[evt.actorIndex];
      if (!actor) return;
      const fromStep = evt.fromStep ?? -1;
      const toStep = evt.toStep ?? 0;
      const pieceId = evt.pieceId;
      const hopDelay = animationSpeed === 'fast' ? 105 : 175;
      let cancelled = false;

      const animateMove = async () => {
        setMovingPieceId(pieceId);
        const locate = (st: number) =>
          is6PlayerMode
            ? getPieceCoord6P(actor.color, st, pieceId)
            : getPieceCoord(actor.color, st, pieceId);

        if (fromStep === -1) {
          soundManager.playSafe();
          setMovingStepPosition(locate(0));
          await new Promise((r) => setTimeout(r, hopDelay + 40));
        } else {
          for (let s = fromStep + 1; s <= toStep; s++) {
            if (cancelled) return;
            soundManager.playPieceStep();
            setMovingStepPosition(locate(s));
            await new Promise((r) => setTimeout(r, hopDelay));
          }
        }
        if (cancelled) return;
        setMovingPieceId(null);
        setMovingStepPosition(null);

        if (evt.captured) {
          soundManager.playCapture();
        } else if (toStep === goalStep) {
          soundManager.playGoal();
        }
      };

      animateMove();
      return () => {
        cancelled = true;
        setMovingPieceId(null);
        setMovingStepPosition(null);
      };
    }
  }, [room.lastEvent, room.seats, animationSpeed, is6PlayerMode, goalStep]);

  // Auto-move when only 1 piece can move on my turn
  useEffect(() => {
    if (
      !autoMoveSinglePiece ||
      !isMyTurn ||
      room.status !== 'playing' ||
      room.phase !== 'SELECT_PIECE' ||
      isRollingAnim ||
      room.movablePieceIds.length !== 1
    ) {
      return;
    }
    const timer = setTimeout(() => {
      onSelectPiece(room.movablePieceIds[0]);
    }, 380);
    return () => clearTimeout(timer);
  }, [
    autoMoveSinglePiece,
    isMyTurn,
    room.status,
    room.phase,
    isRollingAnim,
    room.movablePieceIds,
    onSelectPiece,
  ]);

  const turnPhase: TurnPhase =
    isRollingAnim
      ? 'ROLLING'
      : room.phase === 'SELECT_PIECE'
      ? 'SELECT_PIECE'
      : 'ROLL_DICE';

  const movableForBoard =
    isMyTurn && room.phase === 'SELECT_PIECE' && !isRollingAnim
      ? room.movablePieceIds
      : [];

  const winnerPlayer =
    room.status === 'finished' && room.winnerIndex !== null
      ? players[room.winnerIndex] || null
      : null;

  const playerGreen = players.find((p) => p.color === 'green');
  const playerYellow = players.find((p) => p.color === 'yellow');
  const playerRed = players.find((p) => p.color === 'red');
  const playerBlue = players.find((p) => p.color === 'blue');

  const isSeatControllable = (color?: string) => {
    if (!color) return false;
    return activeSeat.color === color && isMyTurn;
  };

  return (
    <div className="relative min-h-screen w-full ludo-screen-bg flex flex-col justify-between items-center py-2 px-1 overflow-x-hidden select-none">
      {/* Top Bar: Menu, Online Room Badge, Sound */}
      <header className="w-full max-w-[540px] flex items-center justify-between px-1.5 pt-1 pb-1 z-40">
        <button
          onClick={() => setIsMenuOpen(true)}
          aria-label="منوی بازی"
          className="p-2 rounded-xl bg-slate-900/80 border border-yellow-400/40 text-yellow-300 hover:bg-slate-800 transition-colors shadow-lg active:scale-95 cursor-pointer"
          title="منوی بازی"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-900/80 border border-white/20 text-[11px] font-black text-white shadow">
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
            className={`p-2 rounded-xl bg-slate-900/80 border text-white hover:bg-slate-800 transition-colors shadow-lg active:scale-95 cursor-pointer ${
              musicEnabled ? 'border-emerald-400/60' : 'border-white/20'
            }`}
            title={musicEnabled ? 'قطع موسیقی' : 'پخش موسیقی'}
          >
            <Music className={`w-5 h-5 ${musicEnabled ? 'text-emerald-400' : 'text-slate-400'}`} />
          </button>

          <button
            onClick={onToggleSound}
            className="p-2 rounded-xl bg-slate-900/80 border border-white/20 text-white hover:bg-slate-800 transition-colors shadow-lg active:scale-95 cursor-pointer"
            title={soundEnabled ? 'قطع صدا' : 'وصل صدا'}
          >
            {soundEnabled ? (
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
              movablePieceIds={movableForBoard}
              onPieceClick={(pid) => {
                if (isMyTurn) onSelectPiece(pid);
              }}
              movingPieceId={movingPieceId}
              movingStepPosition={movingStepPosition}
              pinStyle={pinStyle}
              boardTheme={boardTheme}
              diceValue={displayDice}
              isRolling={isRollingAnim}
              canRoll={isMyTurn && room.phase === 'ROLL_DICE' && !isRollingAnim}
              onRollDice={onRollDice}
            />
            <div className="w-full mt-2 flex items-center justify-center">
              <PlayerCornerWidget
                player={activePlayer}
                isActive={true}
                diceValue={displayDice}
                isRolling={isRollingAnim}
                turnPhase={turnPhase}
                onRollDice={onRollDice}
                position="bottom-left"
                canLocalControl={isMyTurn}
              />
            </div>
          </div>
        ) : (
          <>
            <div className="w-full flex items-center justify-between px-1 mb-2">
              <PlayerCornerWidget
                player={playerGreen}
                isActive={activePlayer.color === 'green'}
                diceValue={displayDice}
                isRolling={isRollingAnim}
                turnPhase={turnPhase}
                onRollDice={onRollDice}
                position="top-left"
                canLocalControl={isSeatControllable('green')}
              />
              <PlayerCornerWidget
                player={playerYellow}
                isActive={activePlayer.color === 'yellow'}
                diceValue={displayDice}
                isRolling={isRollingAnim}
                turnPhase={turnPhase}
                onRollDice={onRollDice}
                position="top-right"
                canLocalControl={isSeatControllable('yellow')}
              />
            </div>

            <div className="w-full relative px-0.5">
              <Board
                players={players}
                activePlayerColor={activePlayer.color}
                movablePieceIds={movableForBoard}
                onPieceClick={(pid) => {
                  if (isMyTurn) onSelectPiece(pid);
                }}
                movingPieceId={movingPieceId}
                movingStepPosition={movingStepPosition}
                pinStyle={pinStyle}
                boardTheme={boardTheme}
              />
            </div>

            <div className="w-full flex items-center justify-between px-1 mt-2">
              <PlayerCornerWidget
                player={playerRed}
                isActive={activePlayer.color === 'red'}
                diceValue={displayDice}
                isRolling={isRollingAnim}
                turnPhase={turnPhase}
                onRollDice={onRollDice}
                position="bottom-left"
                canLocalControl={isSeatControllable('red')}
              />
              <PlayerCornerWidget
                player={playerBlue}
                isActive={activePlayer.color === 'blue'}
                diceValue={displayDice}
                isRolling={isRollingAnim}
                turnPhase={turnPhase}
                onRollDice={onRollDice}
                position="bottom-right"
                canLocalControl={isSeatControllable('blue')}
              />
            </div>
          </>
        )}
      </main>

      {/* Menu Drawer */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-sm bg-slate-900 border-2 border-yellow-400 rounded-3xl p-5 shadow-2xl relative text-white">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h2 className="text-lg font-black text-yellow-400">منوی اتاق آنلاین ({room.code})</h2>
              <button
                onClick={() => setIsMenuOpen(false)}
                className="p-1 rounded-full text-slate-400 hover:text-white cursor-pointer"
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
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 font-black text-slate-950 flex items-center justify-center gap-2 shadow-lg cursor-pointer"
              >
                <Home className="w-5 h-5" />
                <span>خروج به منوی اصلی</span>
              </button>

              <button
                onClick={() => {
                  soundManager.playClick();
                  setIsRulesOpen(true);
                  setIsMenuOpen(false);
                }}
                className="w-full py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 font-bold flex items-center justify-center gap-2 text-slate-200 border border-slate-700 cursor-pointer"
              >
                <HelpCircle className="w-5 h-5 text-sky-400" />
                <span>قوانین بازی</span>
              </button>

              <button
                onClick={() => setIsMenuOpen(false)}
                className="w-full py-2.5 rounded-xl bg-slate-800/60 text-slate-400 hover:text-white text-xs font-medium text-center cursor-pointer"
              >
                بازگشت به بازی
              </button>
            </div>
          </div>
        </div>
      )}

      <RulesModal isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} />

      {winnerPlayer && (
        <VictoryModal
          winner={winnerPlayer}
          players={players}
          goalStep={goalStep}
          rewardCoins={0}
          isBotMatch={false}
          onPlayAgain={onLeaveRoom}
          onGoHome={onLeaveRoom}
        />
      )}
    </div>
  );
};
