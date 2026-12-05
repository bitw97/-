import React from 'react';
import { PlayerColor, GameMode, GamePhase } from '../types/nardi';
import { DiceSkin, DICE_SKINS } from '../types/themes';
import { Dices, Undo2, User, Bot, Menu } from 'lucide-react';
import { soundManager } from '../utils/audio';

interface GameControlsProps {
  currentTurnPlayer: PlayerColor;
  phase: GamePhase;
  gameMode: GameMode;
  isOnline?: boolean;
  isMyTurnOnline?: boolean;
  isWaitingOnlineGuest?: boolean;
  isAIThinking: boolean;
  isRolling: boolean;
  dice: number[];
  remainingDice: number[];
  diceSkin?: DiceSkin;
  canUndo: boolean;
  canLuckyReroll?: boolean;
  playerSideChoice?: 'white' | 'black' | 'random';
  resolvedPlayerColor?: PlayerColor;
  hasRolledOnce: boolean;
  onRollDice: () => void;
  onUndoMove: () => void;
  onLuckyReroll?: () => void;
  onOpenMainMenu: () => void;
}

const DOT_MAP: Record<number, number[][]> = {
  1: [[1, 1]],
  2: [
    [0, 0],
    [2, 2],
  ],
  3: [
    [0, 0],
    [1, 1],
    [2, 2],
  ],
  4: [
    [0, 0],
    [0, 2],
    [2, 0],
    [2, 2],
  ],
  5: [
    [0, 0],
    [0, 2],
    [1, 1],
    [2, 0],
    [2, 2],
  ],
  6: [
    [0, 0],
    [0, 2],
    [1, 0],
    [1, 2],
    [2, 0],
    [2, 2],
  ],
};

const TrayDie: React.FC<{ value: number; isUsed: boolean; skin: DiceSkin }> = ({
  value,
  isUsed,
  skin,
}) => {
  const dots = DOT_MAP[value] || [];
  return (
    <div
      className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-lg border flex items-center justify-center transition-all duration-200 shrink-0 ${
        skin.border
      } ${
        isUsed
          ? 'opacity-30 grayscale scale-90'
          : 'opacity-100 ring-1 ring-amber-400/70 shadow-md'
      }`}
      style={{
        background: skin.faceBg,
        boxShadow: isUsed ? undefined : skin.shadow,
      }}
      title={isUsed ? `Використано (${value})` : `Доступно: ${value}`}
    >
      <div className="w-[22px] h-[22px] grid grid-cols-3 grid-rows-3 gap-[1.5px] items-center justify-center">
        {[0, 1, 2].map(r =>
          [0, 1, 2].map(c => {
            const hasDot = dots.some(([dr, dc]) => dr === r && dc === c);
            return (
              <div key={`${r}-${c}`} className="flex items-center justify-center w-full h-full">
                {hasDot && (
                  <div
                    className={`w-[4px] h-[4px] sm:w-[4.5px] sm:h-[4.5px] rounded-full ${
                      value === 1 ? skin.oneDotColor : skin.dotColor
                    }`}
                  />
                )}
              </div>
            );
          })
        )}
      </div>
      {isUsed && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/35 rounded-lg">
          <div className="w-5 h-[2px] bg-stone-200/80 rotate-45 rounded-full" />
        </div>
      )}
    </div>
  );
};

export const GameControls: React.FC<GameControlsProps> = ({
  currentTurnPlayer,
  phase,
  gameMode,
  isOnline = false,
  isMyTurnOnline = false,
  isWaitingOnlineGuest = false,
  isAIThinking,
  isRolling,
  dice,
  remainingDice,
  diceSkin = DICE_SKINS.classic_bone,
  canUndo,
  canLuckyReroll = false,
  resolvedPlayerColor = 'white',
  hasRolledOnce,
  onRollDice,
  onUndoMove,
  onLuckyReroll,
  onOpenMainMenu,
}) => {
  const isAITurn = !isOnline && gameMode === 'vs_ai' && currentTurnPlayer !== resolvedPlayerColor;
  const isOpponentOnlineTurn = isOnline && (!isMyTurnOnline || isWaitingOnlineGuest);
  const canHumanAct = !isAITurn && !isOpponentOnlineTurn && phase !== 'game_over';

  const remainingPool = [...remainingDice];
  const trayItems = dice.map(val => {
    const idx = remainingPool.indexOf(val);
    if (idx !== -1) {
      remainingPool.splice(idx, 1);
      return { val, isUsed: false };
    }
    return { val, isUsed: true };
  });

  const turnLabel = isOnline
    ? isWaitingOnlineGuest
      ? 'Очікування суперника...'
      : isMyTurnOnline
      ? `Ваш хід · ${currentTurnPlayer === 'white' ? 'Білі' : 'Чорні'}`
      : `Хід суперника · ${currentTurnPlayer === 'white' ? 'Білі' : 'Чорні'}`
    : currentTurnPlayer === 'white'
    ? gameMode === 'vs_ai'
      ? resolvedPlayerColor === 'white'
        ? 'Ваш хід · Білі'
        : 'Бот · Білі'
      : 'Хід Білих'
    : gameMode === 'vs_ai'
    ? resolvedPlayerColor === 'black'
      ? 'Ваш хід · Чорні'
      : 'Бот · Чорні'
    : 'Хід Чорних';

  const subtitleLabel = isWaitingOnlineGuest
    ? 'Очікуємо підключення другого гравця'
    : isRolling
    ? 'Костяшки летять...'
    : isAITurn || isAIThinking
    ? 'Бот обмірковує хід'
    : isOpponentOnlineTurn
    ? phase === 'rolling'
      ? 'Суперник кидає костяшки'
      : 'Суперник робить хід'
    : phase === 'rolling'
    ? 'Киньте костяшки'
    : 'Оберіть шашку для ходу';

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col gap-1 px-0.5 select-none">
      <div
        className={`w-full flex items-center justify-between gap-2 p-1.5 sm:p-2 bg-stone-900/95 border rounded-xl shadow-lg transition-colors duration-300 ${
          canHumanAct ? 'border-amber-500/60 shadow-amber-900/20' : 'border-amber-900/40'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={() => {
              soundManager.playButtonClick();
              onOpenMainMenu();
            }}
            title="Меню"
            className="min-h-[44px] min-w-[44px] px-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 border border-amber-700/40 text-amber-200 flex items-center justify-center gap-1.5 text-xs font-bold active:scale-95 transition-all cursor-pointer shrink-0"
          >
            <Menu className="w-4 h-4 text-amber-400" />
            <span className="hidden sm:inline">Меню</span>
          </button>

          <div
            className={`w-7 h-7 rounded-full border-2 shadow flex items-center justify-center shrink-0 transition-transform ${
              currentTurnPlayer === 'white'
                ? 'bg-stone-100 border-amber-300'
                : 'bg-stone-900 border-amber-600'
            }`}
          >
            {isAITurn ? (
              <Bot className="w-4 h-4 text-amber-400" />
            ) : (
              <User
                className={`w-4 h-4 ${
                  currentTurnPlayer === 'white' ? 'text-stone-900' : 'text-amber-200'
                }`}
              />
            )}
          </div>

          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold text-amber-100 truncate leading-tight">
                {turnLabel}
              </span>
              {(isAIThinking || isOpponentOnlineTurn) && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-950/80 border border-amber-700/40">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-bounce" />
                </span>
              )}
            </div>
            <span className="text-xs text-amber-200/75 truncate leading-tight">
              {subtitleLabel}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!isRolling && trayItems.length > 0 && phase === 'moving' && (
            <div
              className="flex items-center gap-1 px-1.5 py-1 rounded-xl bg-black/55 border border-amber-800/50 shadow-inner"
              aria-label="Лоток костяшок"
            >
              {trayItems.map((item, idx) => (
                <TrayDie key={idx} value={item.val} isUsed={item.isUsed} skin={diceSkin} />
              ))}
            </div>
          )}

          {phase === 'moving' && canHumanAct && canLuckyReroll && onLuckyReroll && (
            <button
              type="button"
              onClick={() => {
                soundManager.playButtonClick();
                onLuckyReroll();
              }}
              title="Фартова костяшка: перекинути невдалий кидок (раз за партію)"
              className="min-h-[44px] px-2.5 rounded-xl text-xs font-black text-stone-950 bg-gradient-to-r from-emerald-400 to-amber-300 hover:from-emerald-300 hover:to-amber-200 border border-emerald-200 shadow active:scale-95 transition-all flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <span>🎲</span>
              <span>Фарт</span>
            </button>
          )}

          {!isOnline && !isAITurn && (
            <button
              onClick={() => {
                soundManager.playButtonClick();
                onUndoMove();
              }}
              disabled={!canUndo}
              title="Скасувати хід"
              className={`min-h-[44px] px-2.5 sm:px-3 rounded-xl text-xs sm:text-sm font-bold border flex items-center gap-1.5 transition-all shrink-0 ${
                canUndo
                  ? 'bg-amber-950/70 hover:bg-amber-900/80 text-amber-100 border-amber-600/60 active:scale-95 cursor-pointer shadow'
                  : 'bg-stone-900/50 text-stone-500 border-stone-800 opacity-60 cursor-not-allowed'
              }`}
            >
              <Undo2 className="w-4 h-4 shrink-0" />
              <span className="hidden xs:inline">Скасувати</span>
            </button>
          )}

          {phase === 'rolling' && canHumanAct && (
            <button
              onClick={() => {
                soundManager.playButtonClick();
                onRollDice();
              }}
              disabled={isRolling}
              className="min-h-[44px] px-3.5 sm:px-4 rounded-xl text-sm font-black text-stone-950 bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500 hover:from-amber-300 hover:to-amber-400 shadow-lg shadow-amber-500/25 active:scale-95 transition-all flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-60"
            >
              <Dices className="w-4 h-4 shrink-0" />
              <span>Кинути</span>
            </button>
          )}
        </div>
      </div>

      {!hasRolledOnce && phase === 'rolling' && canHumanAct && !isRolling && (
        <div className="text-center text-xs text-amber-300/85 py-0.5">
          Підказка: натисніть «Кинути» або потрусіть телефон для кидка
        </div>
      )}
    </div>
  );
};
