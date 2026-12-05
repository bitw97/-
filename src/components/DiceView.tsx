import React from 'react';
import { motion } from 'motion/react';

interface DiceViewProps {
  dice: number[];
  remainingDice: number[];
  isRolling: boolean;
  onDieClick?: (dieValue: number) => void;
  selectedDie?: number | null;
}

// 6 dot positions in a 3x3 grid
const DOT_POSITIONS: Record<number, number[][]> = {
  1: [[1, 1]],
  2: [[0, 0], [2, 2]],
  3: [[0, 0], [1, 1], [2, 2]],
  4: [[0, 0], [0, 2], [2, 0], [2, 2]],
  5: [[0, 0], [0, 2], [1, 1], [2, 0], [2, 2]],
  6: [[0, 0], [0, 2], [1, 0], [1, 2], [2, 0], [2, 2]],
};

export const DiceView: React.FC<DiceViewProps> = ({
  dice,
  remainingDice,
  isRolling,
  onDieClick,
  selectedDie
}) => {
  if (dice.length === 0 && !isRolling) {
    return null;
  }

  // Count remaining occurrences for each value
  const remainingCounts = remainingDice.reduce<Record<number, number>>((acc, val) => {
    acc[val] = (acc[val] || 0) + 1;
    return acc;
  }, {});

  // For rendering, mark used dice as dimmed
  const renderedDice = dice.map((val, idx) => {
    // If this occurrence has an available count
    const occurrencesBefore = dice.slice(0, idx).filter(v => v === val).length;
    const available = (remainingCounts[val] || 0) > occurrencesBefore;
    return { val, available, id: `${val}-${idx}` };
  });

  return (
    <div className="flex items-center justify-center gap-2.5 sm:gap-4 py-1">
      {renderedDice.map((die, idx) => {
        const dots = DOT_POSITIONS[die.val] || [];
        const isUsed = !die.available;
        const isSelected = selectedDie === die.val && !isUsed;

        return (
          <motion.div
            key={die.id}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={
              isRolling
                ? {
                    rotate: [0, 180, 360, 540, 720],
                    scale: [0.9, 1.15, 0.95, 1],
                    x: [0, (idx % 2 === 0 ? -12 : 12), (idx % 2 === 0 ? 8 : -8), 0],
                    y: [0, -15, 5, 0]
                  }
                : {
                    rotate: 0,
                    scale: isSelected ? 1.08 : 1,
                    x: 0,
                    y: 0,
                    opacity: isUsed ? 0.35 : 1
                  }
            }
            transition={isRolling ? { duration: 0.6, ease: 'easeInOut' } : { duration: 0.2 }}
            onClick={() => {
              if (!isUsed && onDieClick) {
                onDieClick(die.val);
              }
            }}
            className={`relative w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center cursor-pointer transition-all ${
              isUsed
                ? 'bg-amber-950/40 border border-amber-900/40 opacity-40 grayscale'
                : isSelected
                ? 'bg-amber-100 border-2 border-amber-400 shadow-lg shadow-amber-500/30 -translate-y-0.5'
                : 'bg-gradient-to-b from-stone-50 to-stone-200 border border-stone-300 shadow-md shadow-black/40 hover:brightness-105 active:scale-95'
            }`}
            style={{
              boxShadow: isUsed
                ? 'none'
                : 'inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -2px 3px rgba(0,0,0,0.25), 0 4px 8px rgba(0,0,0,0.4)'
            }}
          >
            {/* 3x3 Dot Grid */}
            <div className="w-7 h-7 sm:w-8 sm:h-8 grid grid-cols-3 grid-rows-3 gap-0.5 pointer-events-none">
              {[0, 1, 2].map(r =>
                [0, 1, 2].map(c => {
                  const hasDot = dots.some(([dr, dc]) => dr === r && dc === c);
                  return (
                    <div key={`${r}-${c}`} className="flex items-center justify-center">
                      {hasDot && (
                        <div
                          className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ${
                            die.val === 1
                              ? 'bg-red-600 shadow-sm'
                              : 'bg-stone-900 shadow-inner'
                          }`}
                        />
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Checkmark indicator for played die */}
            {isUsed && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-xl">
                <span className="text-stone-400 text-xs font-bold font-mono">✕</span>
              </div>
            )}
          </motion.div>
        );
      })}
    </div>
  );
};
