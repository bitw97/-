import React from 'react';
import { X, Bot, Users, Zap, UserCheck, Play } from 'lucide-react';
import { GameMode, AIDifficulty } from '../types/nardi';
import { soundManager } from '../utils/audio';

interface NewGameModalProps {
  isOpen: boolean;
  onClose: () => void;
  gameMode: GameMode;
  aiDifficulty: AIDifficulty;
  playerSideChoice: 'white' | 'black' | 'random';
  onStartLocalGame: (
    mode: GameMode,
    difficulty: AIDifficulty,
    side: 'white' | 'black' | 'random'
  ) => void;
  onQuickOnlineMatch: () => void;
  onOpenFriends: () => void;
}

export const NewGameModal: React.FC<NewGameModalProps> = ({
  isOpen,
  onClose,
  gameMode,
  aiDifficulty,
  playerSideChoice,
  onStartLocalGame,
  onQuickOnlineMatch,
  onOpenFriends,
}) => {
  const [selectedMode, setSelectedMode] = React.useState<GameMode>(gameMode);
  const [selectedDiff, setSelectedDiff] = React.useState<AIDifficulty>(aiDifficulty);
  const [selectedSide, setSelectedSide] = React.useState<'white' | 'black' | 'random'>(
    playerSideChoice
  );

  React.useEffect(() => {
    if (isOpen) {
      setSelectedMode(gameMode);
      setSelectedDiff(aiDifficulty);
      setSelectedSide(playerSideChoice);
    }
  }, [isOpen, gameMode, aiDifficulty, playerSideChoice]);

  if (!isOpen) return null;

  const diffInfo: Record<AIDifficulty, { label: string; desc: string }> = {
    easy: {
      label: 'Легкий',
      desc: 'Прощає помилки, грає спокійно без жорстких блоків.',
    },
    medium: {
      label: 'Середній',
      desc: 'Збалансована тактика, будує мости та рахує очки.',
    },
    hard: {
      label: 'Майстер',
      desc: 'Глибокий розрахунок, блокує ваш хід і виходить із голови першим.',
    },
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-gradient-to-b from-stone-900 to-stone-950 border-t sm:border border-amber-600/40 p-4 sm:p-5 shadow-2xl text-amber-100 max-h-[90dvh] overflow-y-auto transition-transform duration-200"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-serif font-bold text-amber-200">Нова гра</h2>
          <button
            onClick={() => {
              soundManager.playButtonClick();
              onClose();
            }}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-stone-300 hover:text-amber-100 hover:bg-stone-800 active:scale-95 transition-all cursor-pointer"
            aria-label="Закрити"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode selection */}
        <div className="space-y-2 mb-4">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-400/90">
            Режим партії
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                soundManager.playButtonClick();
                setSelectedMode('vs_ai');
              }}
              className={`min-h-[52px] p-2.5 rounded-xl border text-left flex items-center gap-2.5 transition-all active:scale-95 cursor-pointer ${
                selectedMode === 'vs_ai'
                  ? 'bg-amber-900/50 border-amber-400 text-amber-100 shadow-md'
                  : 'bg-stone-800/70 border-stone-700 text-stone-300 hover:border-stone-500'
              }`}
            >
              <Bot className="w-5 h-5 text-amber-400 shrink-0" />
              <div>
                <div className="text-sm font-bold leading-tight">Проти Бота</div>
                <div className="text-xs text-stone-400">Соло партія</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                soundManager.playButtonClick();
                setSelectedMode('pass_and_play');
              }}
              className={`min-h-[52px] p-2.5 rounded-xl border text-left flex items-center gap-2.5 transition-all active:scale-95 cursor-pointer ${
                selectedMode === 'pass_and_play'
                  ? 'bg-amber-900/50 border-amber-400 text-amber-100 shadow-md'
                  : 'bg-stone-800/70 border-stone-700 text-stone-300 hover:border-stone-500'
              }`}
            >
              <Users className="w-5 h-5 text-blue-400 shrink-0" />
              <div>
                <div className="text-sm font-bold leading-tight">Удвох</div>
                <div className="text-xs text-stone-400">На одному екрані</div>
              </div>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                soundManager.playButtonClick();
                onClose();
                onQuickOnlineMatch();
              }}
              className="min-h-[48px] px-3 py-2 rounded-xl bg-emerald-950/60 hover:bg-emerald-900/70 border border-emerald-500/50 text-emerald-200 flex items-center justify-center gap-2 text-sm font-bold active:scale-95 transition-all cursor-pointer"
            >
              <Zap className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Онлайн</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundManager.playButtonClick();
                onClose();
                onOpenFriends();
              }}
              className="min-h-[48px] px-3 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 border border-amber-700/50 text-amber-200 flex items-center justify-center gap-2 text-sm font-bold active:scale-95 transition-all cursor-pointer"
            >
              <UserCheck className="w-4 h-4 text-amber-400 shrink-0" />
              <span>З другом</span>
            </button>
          </div>
        </div>

        {/* Bot options */}
        {selectedMode === 'vs_ai' && (
          <div className="space-y-4 mb-5 p-3 rounded-xl bg-black/35 border border-amber-900/40">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-amber-400/90 mb-2">
                Ваша сторона
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'white', label: 'Білі', icon: '⚪' },
                    { id: 'random', label: 'Рандом', icon: '🎲' },
                    { id: 'black', label: 'Чорні', icon: '⚫' },
                  ] as const
                ).map(side => (
                  <button
                    key={side.id}
                    type="button"
                    onClick={() => {
                      soundManager.playButtonClick();
                      setSelectedSide(side.id);
                    }}
                    className={`min-h-[44px] rounded-xl text-sm font-bold border flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer ${
                      selectedSide === side.id
                        ? 'bg-amber-600 border-amber-400 text-stone-950 shadow'
                        : 'bg-stone-900 border-stone-700 text-stone-300 hover:border-stone-500'
                    }`}
                  >
                    <span>{side.icon}</span>
                    <span>{side.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-amber-400/90 mb-2">
                Складність бота
              </p>
              <div className="grid grid-cols-3 gap-2 mb-2">
                {(['easy', 'medium', 'hard'] as AIDifficulty[]).map(diff => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => {
                      soundManager.playButtonClick();
                      setSelectedDiff(diff);
                    }}
                    className={`min-h-[44px] rounded-xl text-sm font-bold border active:scale-95 transition-all cursor-pointer ${
                      selectedDiff === diff
                        ? 'bg-amber-600 border-amber-400 text-stone-950 shadow'
                        : 'bg-stone-900 border-stone-700 text-stone-300 hover:border-stone-500'
                    }`}
                  >
                    {diffInfo[diff].label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-stone-300 leading-snug">
                {diffInfo[selectedDiff].desc}
              </p>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            soundManager.playButtonClick();
            onStartLocalGame(selectedMode, selectedDiff, selectedSide);
            onClose();
          }}
          className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-stone-950 font-black text-base shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer"
        >
          <Play className="w-5 h-5 fill-stone-950" />
          <span>Почати партію</span>
        </button>
      </div>
    </div>
  );
};
