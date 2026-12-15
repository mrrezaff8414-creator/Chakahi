import React, { useState, useEffect } from 'react';
import { X, Sparkles, Coins, Gem, Clock } from 'lucide-react';
import { soundManager } from '../../utils/audio';
import { toPersianDigits } from '../../utils/boardLogic';
import { SPIN_COOLDOWN_MS } from '../../utils/playerProfile';

interface SpinWheelModalProps {
  isOpen: boolean;
  lastSpinAt: number;
  onClose: () => void;
  onReward: (coins: number, diamonds: number) => void;
}

const PRIZES = [
  { label: '200', coins: 200, diamonds: 0, color: '#E52521' },
  { label: '3 💎', coins: 0, diamonds: 3, color: '#1EA7FD' },
  { label: '350', coins: 350, diamonds: 0, color: '#FFD200' },
  { label: '100', coins: 100, diamonds: 0, color: '#009A44' },
  { label: '500', coins: 500, diamonds: 0, color: '#9333EA' },
  { label: '150', coins: 150, diamonds: 0, color: '#0284C7' },
  { label: '250', coins: 250, diamonds: 0, color: '#F97316' },
  { label: '400', coins: 400, diamonds: 0, color: '#16A34A' },
];

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => n.toString().padStart(2, '0');
  return toPersianDigits(`${pad(hrs)}:${pad(mins)}:${pad(secs)}`);
}

export const SpinWheelModal: React.FC<SpinWheelModalProps> = ({
  isOpen,
  lastSpinAt,
  onClose,
  onReward,
}) => {
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [wonPrize, setWonPrize] = useState<(typeof PRIZES)[number] | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!isOpen) return;
    setNow(Date.now());
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen]);

  if (!isOpen) return null;

  const remainingMs = Math.max(0, (lastSpinAt || 0) + SPIN_COOLDOWN_MS - now);
  const canSpin = remainingMs === 0;

  const handleSpin = () => {
    if (isSpinning || !canSpin) return;
    soundManager.playDiceRoll();
    setIsSpinning(true);
    setWonPrize(null);

    const sliceAngle = 360 / PRIZES.length;
    const winningIndex = Math.floor(Math.random() * PRIZES.length);
    const targetSliceCenter = winningIndex * sliceAngle + sliceAngle / 2;
    const extraSpins = 5 * 360;
    const nextRotation = rotation + extraSpins + (360 - (rotation % 360)) + (360 - targetSliceCenter);

    setRotation(nextRotation);

    setTimeout(() => {
      const prize = PRIZES[winningIndex];
      setIsSpinning(false);
      setWonPrize(prize);
      soundManager.playWinFanfare();
      onReward(prize.coins, prize.diamonds);
      setNow(Date.now());
    }, 3200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-sm bg-gradient-to-b from-[#164a9c] to-[#0a275c] border-[3px] border-[#FFD200] rounded-3xl p-5 shadow-2xl text-white text-center relative">
        <button
          type="button"
          onClick={() => {
            if (!isSpinning) {
              soundManager.playClick();
              onClose();
            }
          }}
          className="absolute top-4 left-4 p-1.5 rounded-full bg-slate-950/50 text-slate-300 hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 className="text-lg font-black text-[#FFD200]">گردونه شانس روزانه</h2>
        <p className="text-xs text-sky-200 mt-0.5">هر ۲۴ ساعت یک‌بار بچرخانید و جایزه بگیرید!</p>

        {/* Wheel */}
        <div className="relative mx-auto mt-5 w-60 h-60 flex items-center justify-center">
          {/* Top Pointer Triangle */}
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-20">
            <svg width="26" height="26" viewBox="0 0 26 26">
              <polygon points="13,24 2,2 24,2" fill="#FFD200" stroke="#78350F" strokeWidth="2" />
            </svg>
          </div>

          <div
            className={`w-full h-full rounded-full border-4 border-[#FFD200] shadow-[0_0_25px_rgba(255,210,0,0.45)] overflow-hidden ${
              !canSpin && !isSpinning ? 'opacity-80' : ''
            }`}
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: isSpinning ? 'transform 3.1s cubic-bezier(0.12, 0.8, 0.15, 1)' : 'none',
            }}
          >
            <svg viewBox="0 0 200 200" className="w-full h-full">
              {PRIZES.map((p, idx) => {
                const startAngle = (idx * 360) / PRIZES.length - 90;
                const endAngle = ((idx + 1) * 360) / PRIZES.length - 90;
                const startRad = (startAngle * Math.PI) / 180;
                const endRad = (endAngle * Math.PI) / 180;
                const x1 = 100 + 100 * Math.cos(startRad);
                const y1 = 100 + 100 * Math.sin(startRad);
                const x2 = 100 + 100 * Math.cos(endRad);
                const y2 = 100 + 100 * Math.sin(endRad);
                const midAngle = (startAngle + endAngle) / 2;
                const midRad = (midAngle * Math.PI) / 180;
                const tx = 100 + 62 * Math.cos(midRad);
                const ty = 100 + 62 * Math.sin(midRad);

                return (
                  <g key={idx}>
                    <path
                      d={`M100,100 L${x1},${y1} A100,100 0 0,1 ${x2},${y2} Z`}
                      fill={p.color}
                      stroke="#FFFFFF"
                      strokeWidth="1.5"
                    />
                    <text
                      x={tx}
                      y={ty}
                      fill={p.color === '#FFD200' ? '#0F172A' : '#FFFFFF'}
                      fontSize="12"
                      fontWeight="900"
                      textAnchor="middle"
                      dominantBaseline="central"
                      transform={`rotate(${midAngle + 90}, ${tx}, ${ty})`}
                    >
                      {p.label}
                    </text>
                  </g>
                );
              })}
              <circle cx="100" cy="100" r="18" fill="#FFD200" stroke="#78350F" strokeWidth="3" />
            </svg>
          </div>
        </div>

        {/* Reward Feedback */}
        {wonPrize && (
          <div className="mt-4 p-2.5 rounded-2xl bg-emerald-950/70 border border-emerald-400/50 text-emerald-200 text-xs font-black flex items-center justify-center gap-2">
            <Sparkles className="w-4 h-4 text-[#FFD200]" />
            {wonPrize.coins > 0 ? (
              <span className="flex items-center gap-1">
                تبریک! {toPersianDigits(wonPrize.coins)} سکه برنده شدید
                <Coins className="w-4 h-4 text-[#FFD200]" />
              </span>
            ) : (
              <span className="flex items-center gap-1">
                تبریک! {toPersianDigits(wonPrize.diamonds)} الماس برنده شدید
                <Gem className="w-4 h-4 text-sky-400" />
              </span>
            )}
          </div>
        )}

        {!canSpin && !isSpinning ? (
          <div className="mt-5 p-3 rounded-2xl bg-slate-950/70 border border-[#FFD200]/40 text-sky-100 text-xs font-bold flex items-center justify-center gap-2">
            <Clock className="w-4 h-4 text-[#FFD200]" />
            <span>چرخش بعدی تا ۲۴ ساعت دیگر:</span>
            <span className="font-mono font-black text-[#FFD200] text-sm">
              {formatCountdown(remainingMs)}
            </span>
          </div>
        ) : (
          <button
            type="button"
            disabled={isSpinning || !canSpin}
            onClick={handleSpin}
            className="w-full mt-5 py-3 rounded-2xl bg-gradient-to-r from-[#FFD200] to-amber-500 text-slate-950 font-black text-sm shadow-lg disabled:opacity-60 active:scale-95 transition-all cursor-pointer"
          >
            {isSpinning ? 'در حال چرخش...' : 'چرخاندن گردونه روزانه'}
          </button>
        )}
      </div>
    </div>
  );
};
