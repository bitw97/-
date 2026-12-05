import React from 'react';
import { BoardPoint, PlayerColor } from '../types/nardi';
import { BoardTheme, THEMES } from '../types/themes';

interface PointTriangleProps {
  point: BoardPoint;
  isTopRow: boolean;
  pointNumber: number; // 1..24
  isSelected: boolean;
  isDestination: boolean;
  showMoveHints?: boolean;
  isHoveredDrop?: boolean;
  isSelectable: boolean;
  isOpponentDragging?: boolean;
  isLastBotSource?: boolean;
  isLastBotDest?: boolean;
  currentTurnPlayer: PlayerColor;
  theme?: BoardTheme;
  onPointClick: (pointIndex: number) => void;
  onPointerDownChecker?: (pointIndex: number, e: React.PointerEvent) => void;
}

// 8-Pointed Inlaid Rosette Star (uses shared SVG defs on Board.tsx)
const RosetteStar: React.FC<{ isWhite: boolean }> = ({ isWhite }) => (
  <svg
    viewBox="0 0 24 24"
    className="w-full h-full p-[2px] pointer-events-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]"
  >
    <path
      d="M12 2 L14.2 7.8 L20 6 L16.2 11.2 L22 14 L16.2 16.8 L20 22 L14.2 20.2 L12 26 L9.8 20.2 L4 22 L7.8 16.8 L2 14 L7.8 11.2 L4 6 L9.8 7.8 Z"
      transform="scale(0.85) translate(2, -1)"
      fill={`url(#star-grad-${isWhite ? 'w' : 'b'})`}
      stroke={isWhite ? 'rgba(180, 83, 9, 0.7)' : 'rgba(251, 191, 36, 0.7)'}
      strokeWidth="0.6"
    />
    <circle cx="12" cy="12" r="2.2" fill={isWhite ? '#b45309' : '#f59e0b'} />
  </svg>
);

const PointTriangleInner: React.FC<PointTriangleProps> = ({
  point,
  isTopRow,
  pointNumber,
  isSelected,
  isDestination,
  showMoveHints = true,
  isHoveredDrop,
  isSelectable,
  isOpponentDragging,
  isLastBotSource,
  isLastBotDest,
  theme = THEMES.classic_wood,
  onPointClick,
  onPointerDownChecker,
}) => {
  const isDarkTriangle = pointNumber % 2 === 0;
  const maxVisibleCheckers = 5;
  const visualCount = Math.min(point.count, maxVisibleCheckers);
  const showTargetMarker = isDestination && (showMoveHints || isHoveredDrop);

  return (
    <div
      data-point-index={point.index}
      onClick={() => onPointClick(point.index)}
      className={`relative w-full h-full min-w-0 flex flex-col items-center cursor-pointer select-none transition-colors duration-150 ${
        isTopRow ? 'justify-start' : 'justify-end'
      } ${
        isHoveredDrop && isDestination
          ? 'bg-amber-400/35 ring-2 ring-amber-300 rounded-sm z-30'
          : showTargetMarker
          ? 'bg-amber-400/15 ring-1 ring-amber-400/60 rounded-sm'
          : isSelected
          ? 'bg-amber-500/25 ring-2 ring-amber-300 rounded-sm z-20'
          : isLastBotDest
          ? 'bg-emerald-500/20 ring-2 ring-emerald-400/80 rounded-sm z-20'
          : isLastBotSource
          ? 'bg-amber-500/10 ring-1 ring-dashed ring-amber-400/70 rounded-sm'
          : isOpponentDragging
          ? 'bg-purple-600/25 ring-2 ring-purple-400 rounded-sm animate-pulse z-20'
          : isSelectable
          ? 'hover:bg-amber-300/10'
          : ''
      }`}
      style={{ touchAction: 'none' }}
    >
      {/* Always-Visible High-Contrast Point Number Strip */}
      <div
        className={`absolute inset-x-0 z-20 h-5 sm:h-6 flex items-center justify-center pointer-events-none select-none bg-black/55 border-amber-500/25 ${
          isTopRow ? 'top-0 border-b' : 'bottom-0 border-t'
        }`}
      >
        <span
          className={`text-[11px] sm:text-xs font-serif font-extrabold tracking-tight leading-none ${
            isDarkTriangle ? theme.pointNumberDark : theme.pointNumberLight
          }`}
        >
          {pointNumber}
        </span>
      </div>

      {/* Triangle Body Area */}
      <div
        className={`absolute inset-x-0 pointer-events-none ${
          isTopRow ? 'top-5 sm:top-6 bottom-0' : 'top-0 bottom-5 sm:bottom-6'
        }`}
      >
        <svg viewBox="0 0 100 240" preserveAspectRatio="none" className="w-full h-full opacity-95">
          <polygon
            points={isTopRow ? '2,0 98,0 50,224' : '2,240 98,240 50,16'}
            fill={isDarkTriangle ? 'url(#shared-grad-dark)' : 'url(#shared-grad-light)'}
            stroke={isDarkTriangle ? theme.darkTriangleStroke : theme.lightTriangleStroke}
            strokeWidth="1.6"
          />

          {/* Inlaid Spearhead Tip */}
          {isTopRow ? (
            <polygon
              points="50,214 46,224 50,234 54,224"
              fill="url(#shared-spear-grad)"
              stroke="rgba(0,0,0,0.6)"
              strokeWidth="0.8"
            />
          ) : (
            <polygon
              points="50,26 46,16 50,6 54,16"
              fill="url(#shared-spear-grad)"
              stroke="rgba(0,0,0,0.6)"
              strokeWidth="0.8"
            />
          )}
        </svg>
      </div>

      {/* Target Circle Marker for Legal Destinations */}
      {showTargetMarker && (
        <div
          className={`absolute z-30 flex items-center justify-center pointer-events-none ${
            isTopRow ? 'bottom-1.5 sm:bottom-2.5' : 'top-1.5 sm:top-2.5'
          }`}
        >
          <div
            className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full border-2 flex items-center justify-center transition-transform duration-150 shadow-lg ${
              isHoveredDrop
                ? 'border-yellow-200 bg-amber-400/50 scale-125'
                : 'border-amber-300 bg-amber-400/25 animate-pulse'
            }`}
          >
            <div className="w-2.5 h-2.5 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(251,191,36,0.9)]" />
          </div>
        </div>
      )}

      {/* Real-time opponent lift badge */}
      {isOpponentDragging && (
        <div
          className={`absolute z-30 flex items-center justify-center pointer-events-none ${
            isTopRow ? 'bottom-2' : 'top-2'
          }`}
        >
          <span className="px-1.5 py-0.5 rounded bg-purple-900/95 border border-purple-400 text-purple-100 text-[10px] font-bold shadow-lg animate-bounce">
            Тягне
          </span>
        </div>
      )}

      {/* Checkers Neat Overlapping Fan */}
      {point.count > 0 && point.player && (
        <div
          className={`relative z-10 w-full flex items-center ${
            isTopRow ? 'flex-col pt-6 sm:pt-7' : 'flex-col-reverse pb-6 sm:pb-7'
          }`}
        >
          {Array.from({ length: visualCount }).map((_, idx) => {
            const isTopChecker = idx === visualCount - 1;
            const isWhite = point.player === 'white';
            const fanOverlapClass =
              idx > 0
                ? isTopRow
                  ? '-mt-3 sm:-mt-4 md:-mt-4'
                  : '-mb-3 sm:-mb-4 md:-mb-4'
                : '';

            return (
              <div
                key={idx}
                onPointerDown={e => {
                  if (isTopChecker && isSelectable && onPointerDownChecker) {
                    onPointerDownChecker(point.index, e);
                  }
                }}
                className={`relative w-8 h-8 sm:w-10 sm:h-10 md:w-11 md:h-11 rounded-full flex items-center justify-center transition-transform duration-150 ${fanOverlapClass} ${
                  isTopChecker && isSelectable ? 'cursor-grab active:cursor-grabbing' : ''
                } ${
                  isSelected && isTopChecker
                    ? 'ring-2 ring-amber-300 scale-110 shadow-2xl shadow-amber-400/50 z-20'
                    : ''
                }`}
                style={{
                  background: isWhite ? theme.whiteCheckerGrad : theme.blackCheckerGrad,
                  boxShadow: isWhite ? theme.whiteCheckerShadow : theme.blackCheckerShadow,
                }}
              >
                <div className="absolute inset-[2px] rounded-full border border-black/30 pointer-events-none" />

                <div
                  className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full border flex items-center justify-center pointer-events-none shadow-inner relative overflow-hidden ${
                    isWhite
                      ? `${theme.whiteCheckerBorder} ${theme.whiteCheckerInner}`
                      : `${theme.blackCheckerBorder} ${theme.blackCheckerInner}`
                  }`}
                >
                  <div className="absolute -top-1 inset-x-0 h-2 bg-gradient-to-b from-white/30 to-transparent rounded-full pointer-events-none" />

                  {isTopChecker && point.count > 5 ? (
                    <span
                      className={`text-xs sm:text-sm font-black font-mono leading-none ${
                        isWhite ? 'text-stone-950' : 'text-amber-200'
                      }`}
                    >
                      {point.count}
                    </span>
                  ) : (
                    <RosetteStar isWhite={isWhite} />
                  )}
                </div>

                {isTopChecker && isSelectable && !isSelected && (
                  <div className="absolute inset-0 rounded-full border-2 border-amber-400/75 animate-pulse pointer-events-none shadow-[0_0_8px_rgba(245,158,11,0.5)]" />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const PointTriangle = React.memo(PointTriangleInner, (prev, next) => {
  return (
    prev.point.count === next.point.count &&
    prev.point.player === next.point.player &&
    prev.isTopRow === next.isTopRow &&
    prev.pointNumber === next.pointNumber &&
    prev.isSelected === next.isSelected &&
    prev.isDestination === next.isDestination &&
    prev.showMoveHints === next.showMoveHints &&
    prev.isHoveredDrop === next.isHoveredDrop &&
    prev.isSelectable === next.isSelectable &&
    prev.isOpponentDragging === next.isOpponentDragging &&
    prev.isLastBotSource === next.isLastBotSource &&
    prev.isLastBotDest === next.isLastBotDest &&
    prev.currentTurnPlayer === next.currentTurnPlayer &&
    prev.theme?.id === next.theme?.id
  );
});
