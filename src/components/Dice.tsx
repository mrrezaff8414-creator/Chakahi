import React from 'react';

interface DiceProps {
  value: number;
  isRolling: boolean;
  canRoll: boolean;
  onRoll?: () => void;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Standard Pure White Dice (تاس سفید استاندارد)
 * High contrast, crystal-clear deep black dots, 3D beveled white body,
 * and high-speed snappy rolling animation.
 */
export const Dice: React.FC<DiceProps> = ({
  value,
  isRolling,
  canRoll,
  onRoll,
  size = 'md',
}) => {
  const sizeClasses = {
    sm: 'w-12 h-12 rounded-xl p-1',
    md: 'w-16 h-16 sm:w-20 sm:h-20 rounded-2xl p-2 sm:p-2.5',
    lg: 'w-20 h-20 sm:w-24 sm:h-24 rounded-3xl p-3',
  }[size];

  // Dot styling: deep glossy black with realistic indentation
  const dotClass =
    'w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full bg-[#0F172A] shadow-[inset_0_1.5px_2px_rgba(0,0,0,0.9),0_1px_1px_rgba(255,255,255,0.7)] transition-transform';
  const centerDotClass =
    'w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-[#0F172A] shadow-[inset_0_1.5px_2px_rgba(0,0,0,0.9),0_1px_1px_rgba(255,255,255,0.7)]';
  const emptyCell = 'w-3 h-3 sm:w-3.5 sm:h-3.5 opacity-0';

  const renderDots = (val: number) => {
    switch (val) {
      case 1:
        return (
          <div className="grid grid-cols-3 grid-rows-3 w-full h-full place-items-center">
            <div className={emptyCell} />
            <div className={emptyCell} />
            <div className={emptyCell} />
            <div className={emptyCell} />
            <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#0F172A] shadow-[inset_0_2px_3px_rgba(0,0,0,0.9),0_1px_1.5px_rgba(255,255,255,0.8)] border border-black/10" />
            <div className={emptyCell} />
            <div className={emptyCell} />
            <div className={emptyCell} />
            <div className={emptyCell} />
          </div>
        );
      case 2:
        return (
          <div className="grid grid-cols-3 grid-rows-3 w-full h-full place-items-center">
            <div className={dotClass} />
            <div className={emptyCell} />
            <div className={emptyCell} />
            <div className={emptyCell} />
            <div className={emptyCell} />
            <div className={emptyCell} />
            <div className={emptyCell} />
            <div className={emptyCell} />
            <div className={dotClass} />
          </div>
        );
      case 3:
        return (
          <div className="grid grid-cols-3 grid-rows-3 w-full h-full place-items-center">
            <div className={dotClass} />
            <div className={emptyCell} />
            <div className={emptyCell} />
            <div className={emptyCell} />
            <div className={centerDotClass} />
            <div className={emptyCell} />
            <div className={emptyCell} />
            <div className={emptyCell} />
            <div className={dotClass} />
          </div>
        );
      case 4:
        return (
          <div className="grid grid-cols-3 grid-rows-3 w-full h-full place-items-center">
            <div className={dotClass} />
            <div className={emptyCell} />
            <div className={dotClass} />
            <div className={emptyCell} />
            <div className={emptyCell} />
            <div className={emptyCell} />
            <div className={dotClass} />
            <div className={emptyCell} />
            <div className={dotClass} />
          </div>
        );
      case 5:
        return (
          <div className="grid grid-cols-3 grid-rows-3 w-full h-full place-items-center">
            <div className={dotClass} />
            <div className={emptyCell} />
            <div className={dotClass} />
            <div className={emptyCell} />
            <div className={centerDotClass} />
            <div className={emptyCell} />
            <div className={dotClass} />
            <div className={emptyCell} />
            <div className={dotClass} />
          </div>
        );
      case 6:
      default:
        return (
          <div className="grid grid-cols-3 grid-rows-3 w-full h-full place-items-center">
            <div className={dotClass} />
            <div className={emptyCell} />
            <div className={dotClass} />
            <div className={dotClass} />
            <div className={emptyCell} />
            <div className={dotClass} />
            <div className={dotClass} />
            <div className={emptyCell} />
            <div className={dotClass} />
          </div>
        );
    }
  };

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        if (canRoll && onRoll) {
          onRoll();
        }
      }}
      disabled={!canRoll || isRolling}
      aria-label={`تاس با شماره ${value}`}
      className={`relative select-none transition-all duration-150 flex items-center justify-center
        ${sizeClasses}
        /* Pure White 3D Die Body */
        bg-gradient-to-b from-white via-[#FCFCFD] to-[#F1F3F5]
        border-2 sm:border-[2.5px] border-[#CBD5E1]
        shadow-[0_8px_20px_rgba(0,0,0,0.35),0_3px_6px_rgba(0,0,0,0.2),inset_0_2px_2px_rgba(255,255,255,1),inset_0_-3px_4px_rgba(15,23,42,0.12)]
        ${
          canRoll && !isRolling
            ? 'cursor-pointer hover:scale-105 active:scale-95 ring-4 ring-amber-400 ring-offset-2 ring-offset-slate-900 animate-pulse'
            : 'cursor-default'
        }
        ${isRolling ? 'animate-fastRoll pointer-events-none' : ''}
      `}
      style={{
        transformStyle: 'preserve-3d',
      }}
    >
      {/* Subtle glossy sheen over top-left */}
      <div className="absolute top-1 left-1.5 right-1.5 h-1/3 bg-gradient-to-b from-white/90 to-transparent rounded-t-xl pointer-events-none" />

      {/* Render dots */}
      <div className="relative z-10 w-full h-full flex items-center justify-center">
        {renderDots(value)}
      </div>

      {/* Quick badge when 6 comes */}
      {value === 6 && !isRolling && (
        <span className="absolute -top-2 -right-2 bg-emerald-500 text-white text-[9px] sm:text-[10px] font-black px-1.5 py-0.2 rounded-full shadow-md border border-white animate-bounce">
          ۶ جایزه!
        </span>
      )}
    </button>
  );
};
