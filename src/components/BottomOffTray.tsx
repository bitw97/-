import React from 'react';
import { PlayerColor } from '../types/nardi';

interface BottomOffTrayProps {
  offCount: { white: number; black: number };
  whitePips?: number;
  blackPips?: number;
  canBearOff: boolean;
  dieValueForBearOff?: number;
  currentTurnPlayer: PlayerColor;
  isHoveredDrop?: boolean;
  onBearOffClick: () => void;
}

export const BottomOffTray: React.FC<BottomOffTrayProps> = ({
  offCount,
  whitePips,
  blackPips,
  canBearOff,
  dieValueForBearOff,
  currentTurnPlayer,
  isHoveredDrop,
  onBearOffClick,
}) => {
  const isWhite = currentTurnPlayer === 'white';
  const isTargetForWhite = canBearOff && isWhite;
  const isTargetForBlack = canBearOff && !isWhite;

  return (
    <div
      className="w-full mt-1.5 pt-1.5 border-t border-amber-950/90 rounded-xl p-1 sm:p-1.5 flex items-center justify-between gap-1.5 sm:gap-3 select-none shadow-lg"
      style={{
        background:
          'linear-gradient(180deg, rgba(20,9,3,0.95) 0%, rgba(10,4,1,0.98) 100%)',
      }}
    >
      {/* Left Slot: Black's Borne Off Tray */}
      <div
        data-drop-target={isTargetForBlack ? 'bear-off' : undefined}
        onClick={() => {
          if (isTargetForBlack) onBearOffClick();
        }}
        className={`flex-1 min-h-[44px] rounded-lg px-2 py-1 flex items-center justify-between transition-all ${
          isTargetForBlack
            ? isHoveredDrop
              ? 'bg-amber-400/40 ring-2 ring-amber-300 scale-[1.01] shadow-xl shadow-amber-500/40'
              : 'bg-amber-500/25 ring-2 ring-amber-400 cursor-pointer animate-pulse shadow-md'
            : 'bg-black/60 border border-amber-900/40 shadow-inner'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <div className="w-4 h-4 rounded-full bg-gradient-to-tr from-stone-900 to-stone-800 border border-amber-500/40 shadow flex items-center justify-center shrink-0">
            <div className="w-1.5 h-1.5 rounded-full bg-amber-500/70" />
          </div>
          <div className="flex flex-col leading-tight min-w-0">
            <span className="text-xs font-semibold text-stone-200 truncate">
              Чорні {offCount.black}/15
            </span>
            {typeof blackPips === 'number' && (
              <span className="text-[10px] font-mono text-stone-400">
                Очок: {blackPips}
              </span>
            )}
          </div>
        </div>

        {isTargetForBlack ? (
          <div className="px-2 py-1 bg-gradient-to-r from-amber-400 to-amber-500 text-stone-950 rounded text-xs font-bold text-center shadow-md shrink-0">
            Скинути {dieValueForBearOff ? `(${dieValueForBearOff})` : ''}
          </div>
        ) : (
          <div className="flex items-center gap-0.5 overflow-hidden">
            {Array.from({ length: Math.min(offCount.black, 8) }).map((_, i) => (
              <div
                key={i}
                className="w-1.5 sm:w-2 h-5 rounded-sm bg-gradient-to-b from-stone-700 via-stone-800 to-stone-950 border border-stone-600/70"
              />
            ))}
            {offCount.black > 8 && (
              <span className="text-[11px] font-mono text-amber-200 font-bold ml-1">
                +{offCount.black - 8}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Right Slot: White's Borne Off Tray */}
      <div
        data-drop-target={isTargetForWhite ? 'bear-off' : undefined}
        onClick={() => {
          if (isTargetForWhite) onBearOffClick();
        }}
        className={`flex-1 min-h-[44px] rounded-lg px-2 py-1 flex items-center justify-between transition-all ${
          isTargetForWhite
            ? isHoveredDrop
              ? 'bg-amber-400/40 ring-2 ring-amber-300 scale-[1.01] shadow-xl shadow-amber-500/40'
              : 'bg-amber-500/25 ring-2 ring-amber-400 cursor-pointer animate-pulse shadow-md'
            : 'bg-black/60 border border-amber-900/40 shadow-inner'
        }`}
      >
        {isTargetForWhite ? (
          <div className="px-2 py-1 bg-gradient-to-r from-amber-400 to-amber-500 text-stone-950 rounded text-xs font-bold text-center shadow-md shrink-0">
            Скинути {dieValueForBearOff ? `(${dieValueForBearOff})` : ''}
          </div>
        ) : (
          <div className="flex items-center gap-0.5 overflow-hidden">
            {Array.from({ length: Math.min(offCount.white, 8) }).map((_, i) => (
              <div
                key={i}
                className="w-1.5 sm:w-2 h-5 rounded-sm bg-gradient-to-b from-stone-50 via-stone-200 to-stone-400 border border-stone-300"
              />
            ))}
            {offCount.white > 8 && (
              <span className="text-[11px] font-mono text-amber-100 font-bold mr-1">
                +{offCount.white - 8}
              </span>
            )}
          </div>
        )}

        <div className="flex items-center gap-1.5 min-w-0">
          <div className="flex flex-col items-end leading-tight min-w-0">
            <span className="text-xs font-semibold text-amber-100 truncate">
              Білі {offCount.white}/15
            </span>
            {typeof whitePips === 'number' && (
              <span className="text-[10px] font-mono text-amber-300/75">
                Очок: {whitePips}
              </span>
            )}
          </div>
          <div className="w-4 h-4 rounded-full bg-gradient-to-tr from-stone-200 to-white border border-amber-700/30 shadow flex items-center justify-center shrink-0">
            <div className="w-1.5 h-1.5 rounded-full bg-amber-700/70" />
          </div>
        </div>
      </div>
    </div>
  );
};
