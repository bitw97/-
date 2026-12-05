import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { BoardPoint, PlayerColor, Move, GamePhase } from '../types/nardi';
import { PointTriangle } from './PointTriangle';
import { BottomOffTray } from './BottomOffTray';
import { PhysicsDiceBoard } from './PhysicsDiceBoard';
import { BEAR_OFF_POINT, getPipCount } from '../utils/rules';
import { BoardTheme, THEMES, DiceSkin } from '../types/themes';
import { soundManager } from '../utils/audio';

export interface BotFlyingMove {
  from: number;
  to: number;
  player: PlayerColor;
  key: number;
}

interface BoardProps {
  board: BoardPoint[];
  currentTurnPlayer: PlayerColor;
  phase: GamePhase;
  dice: number[];
  remainingDice: number[];
  isRolling: boolean;
  isAIThinking: boolean;
  canHumanRoll?: boolean;
  selectedPoint: number | null;
  legalMovesForSelected: Move[];
  selectablePoints: number[];
  offCount: { white: number; black: number };
  theme?: BoardTheme;
  diceSkin?: DiceSkin;
  showMoveHints?: boolean;
  lastBotMove?: { from: number; to: number } | null;
  botFlyingMove?: BotFlyingMove | null;
  liveOpponentDrag?: { player: PlayerColor; fromPoint: number | null } | null;
  overrideRoll?: () => [number, number] | null;
  onLiveDrag?: (fromPoint: number | null) => void;
  onSelectPoint: (pointIndex: number, forceSelect?: boolean) => void;
  onMakeMove: (move: Move) => void;
  onInvalidPointAction?: (pointIndex: number | 'bear-off', selectedFrom: number | null) => void;
  onRollStart?: () => void;
  onPhysicsRoll: (d1: number, d2: number) => void;
  onDieClick: (val: number) => void;
}

const BrassCorner: React.FC<{ position: 'tl' | 'tr' | 'bl' | 'br' }> = ({ position }) => {
  const rotation =
    position === 'tl'
      ? 'rotate-0'
      : position === 'tr'
      ? 'rotate-90'
      : position === 'br'
      ? 'rotate-180'
      : '-rotate-90';

  const posClass =
    position === 'tl'
      ? 'top-0 left-0'
      : position === 'tr'
      ? 'top-0 right-0'
      : position === 'br'
      ? 'bottom-0 right-0'
      : 'bottom-0 left-0';

  return (
    <div
      className={`absolute ${posClass} ${rotation} w-5 h-5 sm:w-7 sm:h-7 pointer-events-none z-30 opacity-90`}
    >
      <svg viewBox="0 0 40 40" className="w-full h-full drop-shadow-md">
        <path
          d="M0 0 L40 0 L40 8 C22 8 8 22 8 40 L0 40 Z"
          fill="url(#shared-brass-grad)"
          stroke="#451a03"
          strokeWidth="0.8"
        />
        <circle cx="6" cy="6" r="2.5" fill="#451a03" stroke="#fef08a" strokeWidth="0.6" />
        <circle cx="28" cy="4" r="1.5" fill="#451a03" />
        <circle cx="4" cy="28" r="1.5" fill="#451a03" />
      </svg>
    </div>
  );
};

const InlaidCenterRose: React.FC = () => (
  <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20 z-0">
    <svg viewBox="0 0 100 100" className="w-16 h-16 sm:w-24 sm:h-24">
      <circle cx="50" cy="50" r="46" fill="none" stroke="#d97706" strokeWidth="0.75" />
      <circle
        cx="50"
        cy="50"
        r="43"
        fill="none"
        stroke="#b45309"
        strokeWidth="0.5"
        strokeDasharray="1.5 2"
      />
      <circle cx="50" cy="50" r="16" fill="none" stroke="#d97706" strokeWidth="0.75" />
      <polygon points="50,4 53,40 50,50 47,40" fill="url(#shared-rose-light)" />
      <polygon points="50,4 47,40 50,50" fill="url(#shared-rose-dark)" />
      <polygon points="50,96 53,60 50,50 47,60" fill="url(#shared-rose-light)" />
      <polygon points="50,96 47,60 50,50" fill="url(#shared-rose-dark)" />
      <polygon points="4,50 40,47 50,50 40,53" fill="url(#shared-rose-light)" />
      <polygon points="4,50 40,47 50,50" fill="url(#shared-rose-dark)" />
      <polygon points="96,50 60,47 50,50 60,53" fill="url(#shared-rose-light)" />
      <polygon points="96,50 60,47 50,50" fill="url(#shared-rose-dark)" />
      <polygon points="17,17 44,40 50,50 40,44" fill="url(#shared-rose-light)" />
      <polygon points="83,17 56,40 50,50 60,44" fill="url(#shared-rose-dark)" />
      <polygon points="17,83 44,60 50,50 40,56" fill="url(#shared-rose-dark)" />
      <polygon points="83,83 56,60 50,50 60,56" fill="url(#shared-rose-light)" />
      <circle cx="50" cy="50" r="3.5" fill="#f59e0b" stroke="#78350f" strokeWidth="0.8" />
    </svg>
  </div>
);

const TOP_LEFT_INDICES = [11, 10, 9, 8, 7, 6];
const TOP_RIGHT_INDICES = [5, 4, 3, 2, 1, 0];
const BOTTOM_LEFT_INDICES = [12, 13, 14, 15, 16, 17];
const BOTTOM_RIGHT_INDICES = [18, 19, 20, 21, 22, 23];

export const Board: React.FC<BoardProps> = ({
  board,
  currentTurnPlayer,
  phase,
  dice,
  remainingDice,
  isRolling,
  isAIThinking,
  canHumanRoll = true,
  selectedPoint,
  legalMovesForSelected,
  selectablePoints,
  offCount,
  theme = THEMES.classic_wood,
  diceSkin,
  showMoveHints = true,
  lastBotMove,
  botFlyingMove,
  liveOpponentDrag,
  overrideRoll,
  onLiveDrag,
  onSelectPoint,
  onMakeMove,
  onInvalidPointAction,
  onRollStart,
  onPhysicsRoll,
  onDieClick,
}) => {
  const boardRef = useRef<HTMLDivElement | null>(null);
  const floatingDragRef = useRef<HTMLDivElement | null>(null);
  const flyingBotRef = useRef<HTMLDivElement | null>(null);

  // Drag and Drop state (position driven directly via GPU transform on floatingDragRef)
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [draggedPoint, setDraggedPoint] = useState<number | null>(null);
  const [hoveredDropTarget, setHoveredDropTarget] = useState<number | 'bear-off' | null>(null);
  const hoveredTargetRef = useRef<number | 'bear-off' | null>(null);
  const dragStartPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const initialDragPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const [flyingPlayer, setFlyingPlayer] = useState<PlayerColor | null>(null);

  // Memoize pip counts to avoid recalculating on unrelated renders
  const whitePips = useMemo(() => getPipCount(board, 'white'), [board]);
  const blackPips = useMemo(() => getPipCount(board, 'black'), [board]);

  // Bot Arc Flight Animation driven via direct DOM transforms (zero React re-renders per frame)
  useEffect(() => {
    if (!botFlyingMove || !boardRef.current) {
      setFlyingPlayer(null);
      return;
    }

    const fromEl = boardRef.current.querySelector(`[data-point-index="${botFlyingMove.from}"]`);
    const toEl =
      botFlyingMove.to === BEAR_OFF_POINT
        ? boardRef.current.querySelector(`[data-drop-target="bear-off"]`) ||
          boardRef.current.querySelector('[data-point-index="11"]')
        : boardRef.current.querySelector(`[data-point-index="${botFlyingMove.to}"]`);

    if (!fromEl || !toEl) {
      setFlyingPlayer(null);
      return;
    }

    const fromRect = fromEl.getBoundingClientRect();
    const toRect = toEl.getBoundingClientRect();
    const sx = fromRect.left + fromRect.width / 2;
    const sy = fromRect.top + fromRect.height * 0.45;
    const tx = toRect.left + toRect.width / 2;
    const ty = toRect.top + toRect.height * 0.45;

    setFlyingPlayer(botFlyingMove.player);

    const duration = 320;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const ease = 1 - Math.pow(1 - t, 3);
      const arcLift = Math.sin(t * Math.PI) * 34;
      const curX = sx + (tx - sx) * ease;
      const curY = sy + (ty - sy) * ease - arcLift;
      const curScale = 1 + Math.sin(t * Math.PI) * 0.25;

      if (flyingBotRef.current) {
        flyingBotRef.current.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(
          1
        )}px, 0) translate(-50%, -50%) scale(${curScale.toFixed(3)})`;
      }

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setFlyingPlayer(null);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      setFlyingPlayer(null);
    };
  }, [botFlyingMove]);

  const bearOffMove = useMemo(
    () => legalMovesForSelected.find(m => m.to === BEAR_OFF_POINT),
    [legalMovesForSelected]
  );

  // Latest ref wrappers so stable callbacks keep PointTriangle memoized
  const stateRef = useRef({
    phase,
    isAIThinking,
    selectedPoint,
    legalMovesForSelected,
    selectablePoints,
    board,
    onSelectPoint,
    onMakeMove,
    onInvalidPointAction,
    onLiveDrag,
  });
  stateRef.current = {
    phase,
    isAIThinking,
    selectedPoint,
    legalMovesForSelected,
    selectablePoints,
    board,
    onSelectPoint,
    onMakeMove,
    onInvalidPointAction,
    onLiveDrag,
  };

  const handlePointerDownChecker = useCallback((pointIndex: number, e: React.PointerEvent) => {
    const s = stateRef.current;
    if (s.phase !== 'moving' || s.isAIThinking) return;

    soundManager.playCheckerPickUp();
    s.onSelectPoint(pointIndex, true);

    setIsDragging(true);
    setDraggedPoint(pointIndex);
    dragStartPos.current = { x: e.clientX, y: e.clientY };
    initialDragPos.current = { x: e.clientX, y: e.clientY };
    hoveredTargetRef.current = null;
    setHoveredDropTarget(null);

    s.onLiveDrag?.(pointIndex);

    try {
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    } catch {}
  }, []);

  useEffect(() => {
    if (isDragging && floatingDragRef.current) {
      const { x, y } = initialDragPos.current;
      floatingDragRef.current.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(1.15)`;
    }
  }, [isDragging]);

  const handlePointerMove = useCallback(
    (e: PointerEvent) => {
      if (!isDragging || draggedPoint === null) return;

      if (floatingDragRef.current) {
        floatingDragRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%) scale(1.15)`;
      }

      const elementsUnder = document.elementsFromPoint(e.clientX, e.clientY);
      let foundTarget: number | 'bear-off' | null = null;

      for (const el of elementsUnder) {
        if (el.getAttribute('data-drop-target') === 'bear-off') {
          foundTarget = 'bear-off';
          break;
        }
        const ptAttr = el.getAttribute('data-point-index');
        if (ptAttr !== null) {
          const ptIdx = parseInt(ptAttr, 10);
          if (!isNaN(ptIdx)) {
            foundTarget = ptIdx;
            break;
          }
        }
      }

      if (foundTarget !== hoveredTargetRef.current) {
        hoveredTargetRef.current = foundTarget;
        setHoveredDropTarget(foundTarget);
      }
    },
    [isDragging, draggedPoint]
  );

  const handlePointerUp = useCallback(
    (e: PointerEvent) => {
      if (!isDragging || draggedPoint === null) return;

      const s = stateRef.current;
      const distMoved = Math.hypot(
        e.clientX - dragStartPos.current.x,
        e.clientY - dragStartPos.current.y
      );
      const dropTarget = hoveredTargetRef.current;

      if (distMoved > 12) {
        if (dropTarget === 'bear-off') {
          const m = s.legalMovesForSelected.find(move => move.to === BEAR_OFF_POINT);
          if (m) {
            s.onMakeMove(m);
          } else {
            s.onInvalidPointAction?.('bear-off', draggedPoint);
          }
        } else if (typeof dropTarget === 'number') {
          const m = s.legalMovesForSelected.find(move => move.to === dropTarget);
          if (m) {
            s.onMakeMove(m);
          } else if (dropTarget !== draggedPoint) {
            s.onInvalidPointAction?.(dropTarget, draggedPoint);
          }
        }
      }

      setIsDragging(false);
      setDraggedPoint(null);
      hoveredTargetRef.current = null;
      setHoveredDropTarget(null);
      s.onLiveDrag?.(null);
    },
    [isDragging, draggedPoint]
  );

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('pointermove', handlePointerMove, { passive: true });
      window.addEventListener('pointerup', handlePointerUp);
      window.addEventListener('pointercancel', handlePointerUp);
    }
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [isDragging, handlePointerMove, handlePointerUp]);

  const handlePointClick = useCallback((pointIndex: number) => {
    const s = stateRef.current;
    if (s.phase !== 'moving' || s.isAIThinking) return;

    if (s.selectedPoint !== null) {
      const destinationMove = s.legalMovesForSelected.find(m => m.to === pointIndex);
      if (destinationMove) {
        s.onMakeMove(destinationMove);
        return;
      }
      if (s.selectedPoint === pointIndex) {
        s.onSelectPoint(pointIndex);
        return;
      }
      if (s.selectablePoints.includes(pointIndex)) {
        soundManager.playCheckerPickUp();
        s.onSelectPoint(pointIndex, true);
        return;
      }
      s.onInvalidPointAction?.(pointIndex, s.selectedPoint);
      return;
    }

    if (s.selectablePoints.includes(pointIndex)) {
      soundManager.playCheckerPickUp();
      s.onSelectPoint(pointIndex);
    } else if (s.board[pointIndex]?.count > 0) {
      s.onInvalidPointAction?.(pointIndex, null);
    }
  }, []);

  const destSet = useMemo(
    () => new Set(legalMovesForSelected.map(m => m.to)),
    [legalMovesForSelected]
  );
  const selectableSet = useMemo(() => new Set(selectablePoints), [selectablePoints]);

  const renderQuadrant = (indices: number[], isTopRow: boolean) => {
    return (
      <div className="grid grid-cols-6 w-full h-full">
        {indices.map(idx => {
          const pt = board[idx];
          const pointNum = idx + 1;
          const isSelected = selectedPoint === idx;
          const isDestination = destSet.has(idx);
          const isSelectable = selectableSet.has(idx);
          const isHovered = hoveredDropTarget === idx;
          const isOpponentDragging =
            liveOpponentDrag?.player !== currentTurnPlayer && liveOpponentDrag?.fromPoint === idx;
          const isLastBotSource = lastBotMove?.from === idx;
          const isLastBotDest = lastBotMove?.to === idx;

          return (
            <PointTriangle
              key={idx}
              point={pt}
              isTopRow={isTopRow}
              pointNumber={pointNum}
              isSelected={isSelected}
              isDestination={isDestination}
              showMoveHints={showMoveHints}
              isHoveredDrop={isHovered}
              isSelectable={isSelectable}
              isOpponentDragging={Boolean(isOpponentDragging)}
              isLastBotSource={isLastBotSource}
              isLastBotDest={isLastBotDest}
              currentTurnPlayer={currentTurnPlayer}
              theme={theme}
              onPointClick={handlePointClick}
              onPointerDownChecker={handlePointerDownChecker}
            />
          );
        })}
      </div>
    );
  };

  const isWhiteTurn = currentTurnPlayer === 'white';
  const disableRollInput = isAIThinking || !canHumanRoll;

  return (
    <div
      ref={boardRef}
      className="w-full max-w-4xl mx-auto flex flex-col rounded-2xl p-1.5 sm:p-2.5 shadow-2xl border-2 border-amber-950/90 overflow-hidden select-none relative"
      style={{
        background: theme.frameBg,
        boxShadow:
          '0 20px 40px rgba(0,0,0,0.85), inset 0 2px 4px rgba(255,200,120,0.2), inset 0 -4px 8px rgba(0,0,0,0.9)',
      }}
    >
      {/* Shared SVG Gradient Definitions Rendered Once for Maximum Performance */}
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          <linearGradient id="shared-grad-dark" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={theme.darkTriangleGrad[0]} />
            <stop offset="50%" stopColor={theme.darkTriangleGrad[1]} />
            <stop offset="100%" stopColor={theme.darkTriangleGrad[2]} />
          </linearGradient>
          <linearGradient id="shared-grad-light" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={theme.lightTriangleGrad[0]} />
            <stop offset="50%" stopColor={theme.lightTriangleGrad[1]} />
            <stop offset="100%" stopColor={theme.lightTriangleGrad[2]} />
          </linearGradient>
          <linearGradient id="shared-spear-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="50%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#78350f" />
          </linearGradient>
          <linearGradient id="shared-brass-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="30%" stopColor="#eab308" />
            <stop offset="70%" stopColor="#b45309" />
            <stop offset="100%" stopColor="#78350f" />
          </linearGradient>
          <linearGradient id="shared-rose-light" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="100%" stopColor="#ca8a04" />
          </linearGradient>
          <linearGradient id="shared-rose-dark" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#78350f" />
            <stop offset="100%" stopColor="#1e0a02" />
          </linearGradient>
          <linearGradient id="star-grad-w" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="50%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#92400e" />
          </linearGradient>
          <linearGradient id="star-grad-b" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f59e0b" />
            <stop offset="50%" stopColor="#b45309" />
            <stop offset="100%" stopColor="#78350f" />
          </linearGradient>
        </defs>
      </svg>

      <BrassCorner position="tl" />
      <BrassCorner position="tr" />
      <BrassCorner position="bl" />
      <BrassCorner position="br" />

      {/* Playing Board Interior */}
      <div
        className="w-full relative rounded-xl border-2 border-amber-950/80 overflow-hidden flex flex-row justify-between h-[63dvh] min-h-[370px] max-h-[650px] landscape:h-[68dvh] landscape:min-h-[300px]"
        style={{
          background: theme.boardBg,
          boxShadow: 'inset 0 0 25px rgba(0,0,0,0.85)',
        }}
      >
        <div
          className="absolute inset-0 pointer-events-none z-10 opacity-70"
          style={{
            background:
              'linear-gradient(125deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.02) 28%, transparent 45%, rgba(255,255,255,0.08) 75%, transparent 100%)',
          }}
        />

        {/* LEFT TABLE */}
        <div className="flex-1 flex flex-col justify-between relative h-full">
          <div className="h-[44%] w-full flex relative z-10">
            {renderQuadrant(TOP_LEFT_INDICES, true)}
          </div>

          <div className="flex-1 w-full relative flex items-center justify-center pointer-events-none">
            <InlaidCenterRose />
          </div>

          <div className="h-[44%] w-full flex relative z-10">
            {renderQuadrant(BOTTOM_LEFT_INDICES, false)}
          </div>

          {!isWhiteTurn && (
            <div
              className={`absolute inset-0 z-20 ${
                phase === 'rolling' && !disableRollInput ? 'pointer-events-auto' : 'pointer-events-none'
              }`}
            >
              <PhysicsDiceBoard
                currentTurnPlayer="black"
                isRolling={isRolling}
                dice={dice}
                remainingDice={remainingDice}
                canRoll={phase === 'rolling'}
                isAITurn={disableRollInput}
                diceSkin={diceSkin}
                overrideRoll={overrideRoll}
                onRollStart={onRollStart}
                onRollTriggered={onPhysicsRoll}
                onDieClick={onDieClick}
              />
            </div>
          )}
        </div>

        {/* VERTICAL CENTER BAR */}
        <div
          className="w-4 sm:w-7 md:w-9 border-x-2 border-amber-950/80 shadow-2xl flex flex-col items-center justify-between py-3 relative z-30 shrink-0"
          style={{ background: theme.centerBarGrad }}
        >
          <div className="w-2 sm:w-3 h-5 sm:h-7 rounded-sm bg-gradient-to-b from-amber-600 via-amber-400 to-amber-700 border border-amber-900 shadow flex flex-col items-center justify-around py-0.5">
            <div className="w-1 h-1 rounded-full bg-amber-950" />
            <div className="w-1 h-1 rounded-full bg-amber-950" />
          </div>

          <div className="w-3 sm:w-4.5 h-7 sm:h-10 rounded bg-gradient-to-b from-amber-600 via-amber-400 to-amber-700 border border-amber-950 shadow-lg flex flex-col items-center justify-center gap-1">
            <div className="w-1.5 h-1.5 rounded-full bg-stone-950" />
            <div className="w-0.5 sm:w-1 h-2.5 sm:h-3.5 rounded bg-stone-950" />
          </div>

          <div className="w-2 sm:w-3 h-5 sm:h-7 rounded-sm bg-gradient-to-b from-amber-600 via-amber-400 to-amber-700 border border-amber-900 shadow flex flex-col items-center justify-around py-0.5">
            <div className="w-1 h-1 rounded-full bg-amber-950" />
            <div className="w-1 h-1 rounded-full bg-amber-950" />
          </div>
        </div>

        {/* RIGHT TABLE */}
        <div className="flex-1 flex flex-col justify-between relative h-full">
          <div className="h-[44%] w-full flex relative z-10">
            {renderQuadrant(TOP_RIGHT_INDICES, true)}
          </div>

          <div className="flex-1 w-full relative flex items-center justify-center pointer-events-none">
            <InlaidCenterRose />
          </div>

          <div className="h-[44%] w-full flex relative z-10">
            {renderQuadrant(BOTTOM_RIGHT_INDICES, false)}
          </div>

          {isWhiteTurn && (
            <div
              className={`absolute inset-0 z-20 ${
                phase === 'rolling' && !disableRollInput ? 'pointer-events-auto' : 'pointer-events-none'
              }`}
            >
              <PhysicsDiceBoard
                currentTurnPlayer="white"
                isRolling={isRolling}
                dice={dice}
                remainingDice={remainingDice}
                canRoll={phase === 'rolling'}
                isAITurn={disableRollInput}
                diceSkin={diceSkin}
                overrideRoll={overrideRoll}
                onRollStart={onRollStart}
                onRollTriggered={onPhysicsRoll}
                onDieClick={onDieClick}
              />
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM BEARING OFF TRAY */}
      <BottomOffTray
        offCount={offCount}
        whitePips={whitePips}
        blackPips={blackPips}
        canBearOff={Boolean(bearOffMove)}
        dieValueForBearOff={bearOffMove?.dieValue}
        currentTurnPlayer={currentTurnPlayer}
        isHoveredDrop={hoveredDropTarget === 'bear-off'}
        onBearOffClick={() => {
          if (bearOffMove) {
            onMakeMove(bearOffMove);
          }
        }}
      />

      {/* Floating Dragged Checker (GPU translate3d, zero React re-renders during drag) */}
      {isDragging && draggedPoint !== null && (
        <div
          ref={floatingDragRef}
          className="fixed top-0 left-0 pointer-events-none z-50 w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center shadow-2xl ring-2 ring-amber-300 will-change-transform"
          style={{
            background:
              currentTurnPlayer === 'white' ? theme.whiteCheckerGrad : theme.blackCheckerGrad,
            boxShadow:
              currentTurnPlayer === 'white'
                ? theme.whiteCheckerShadow
                : theme.blackCheckerShadow,
          }}
        >
          <div className="absolute inset-[2px] rounded-full border border-black/25 pointer-events-none" />
          <div
            className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full border flex items-center justify-center shadow-inner relative overflow-hidden ${
              currentTurnPlayer === 'white'
                ? `${theme.whiteCheckerBorder} ${theme.whiteCheckerInner}`
                : `${theme.blackCheckerBorder} ${theme.blackCheckerInner}`
            }`}
          >
            <div className="absolute -top-1 inset-x-0 h-2 bg-gradient-to-b from-white/40 to-transparent rounded-full" />
            <svg viewBox="0 0 24 24" className="w-full h-full p-0.5 pointer-events-none drop-shadow-sm">
              <path
                d="M12 2 L14.2 7.8 L20 6 L16.2 11.2 L22 14 L16.2 16.8 L20 22 L14.2 20.2 L12 26 L9.8 20.2 L4 22 L7.8 16.8 L2 14 L7.8 11.2 L4 6 L9.8 7.8 Z"
                transform="scale(0.85) translate(2, -1)"
                fill={currentTurnPlayer === 'white' ? '#d97706' : '#f59e0b'}
                stroke="rgba(0,0,0,0.5)"
                strokeWidth="0.5"
              />
              <circle
                cx="12"
                cy="12"
                r="2.2"
                fill={currentTurnPlayer === 'white' ? '#b45309' : '#eab308'}
              />
            </svg>
          </div>
        </div>
      )}

      {/* Bot Arc-Flying Checker Overlay (GPU translate3d, zero React re-renders per frame) */}
      {flyingPlayer && (
        <div
          ref={flyingBotRef}
          className="fixed top-0 left-0 pointer-events-none z-50 w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center shadow-2xl ring-2 ring-emerald-300/90 will-change-transform"
          style={{
            background:
              flyingPlayer === 'white' ? theme.whiteCheckerGrad : theme.blackCheckerGrad,
            boxShadow:
              flyingPlayer === 'white' ? theme.whiteCheckerShadow : theme.blackCheckerShadow,
          }}
        >
          <div className="absolute inset-[2px] rounded-full border border-black/25 pointer-events-none" />
          <div
            className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full border flex items-center justify-center shadow-inner relative overflow-hidden ${
              flyingPlayer === 'white'
                ? `${theme.whiteCheckerBorder} ${theme.whiteCheckerInner}`
                : `${theme.blackCheckerBorder} ${theme.blackCheckerInner}`
            }`}
          >
            <div className="w-2 h-2 rounded-full bg-amber-400" />
          </div>
        </div>
      )}
    </div>
  );
};
