import React, { useState } from 'react';
import { X, Palette, Check, Dices, Lock, Sparkles } from 'lucide-react';
import { ThemeId, THEMES, DiceSkinId, DICE_SKINS, BoardTheme } from '../types/themes';
import { STORY_BOSSES } from '../types/story';
import { soundManager } from '../utils/audio';

interface ThemeSelectorModalProps {
  isOpen: boolean;
  activeThemeId: ThemeId;
  activeDiceSkinId: DiceSkinId;
  unlockedThemes: ThemeId[];
  unlockedDiceSkins: DiceSkinId[];
  inventoryTea?: number;
  currentStoryLevel?: number;
  onSelectTheme: (themeId: ThemeId) => void;
  onSelectDiceSkin: (skinId: DiceSkinId) => void;
  onUnlockThemeWithTea?: (themeId: ThemeId, cost: number) => void;
  onUnlockDiceSkinWithTea?: (skinId: DiceSkinId, cost: number) => void;
  onClose: () => void;
}

const MiniBoardPreview: React.FC<{ theme: BoardTheme }> = ({ theme }) => {
  return (
    <div
      className="w-16 h-12 rounded-lg p-1 border border-stone-600/60 shadow-md shrink-0 relative overflow-hidden"
      style={{ background: theme.frameBg }}
    >
      <div
        className="w-full h-full rounded-[4px] relative overflow-hidden flex"
        style={{ background: theme.feltBg }}
      >
        <svg viewBox="0 0 100 60" className="w-full h-full">
          {/* Left 4 triangles */}
          {[0, 1, 2, 3].map(i => {
            const x = 3 + i * 11;
            const isDark = i % 2 === 0;
            return (
              <g key={`l-${i}`}>
                <polygon
                  points={`${x},0 ${x + 10},0 ${x + 5},25`}
                  fill={isDark ? theme.darkTriangleGrad[0] : theme.lightTriangleGrad[0]}
                  stroke={isDark ? theme.darkTriangleStroke : theme.lightTriangleStroke}
                  strokeWidth="0.6"
                />
                <polygon
                  points={`${x},60 ${x + 10},60 ${x + 5},35`}
                  fill={isDark ? theme.lightTriangleGrad[0] : theme.darkTriangleGrad[0]}
                  stroke={isDark ? theme.lightTriangleStroke : theme.darkTriangleStroke}
                  strokeWidth="0.6"
                />
              </g>
            );
          })}
          {/* Center bar */}
          <rect x="47" y="0" width="6" height="60" fill="#140904" stroke={theme.accentColor} strokeOpacity="0.4" strokeWidth="0.6" />
          {/* Right 4 triangles */}
          {[0, 1, 2, 3].map(i => {
            const x = 56 + i * 11;
            const isDark = i % 2 === 0;
            return (
              <g key={`r-${i}`}>
                <polygon
                  points={`${x},0 ${x + 10},0 ${x + 5},25`}
                  fill={isDark ? theme.darkTriangleGrad[0] : theme.lightTriangleGrad[0]}
                  stroke={isDark ? theme.darkTriangleStroke : theme.lightTriangleStroke}
                  strokeWidth="0.6"
                />
                <polygon
                  points={`${x},60 ${x + 10},60 ${x + 5},35`}
                  fill={isDark ? theme.lightTriangleGrad[0] : theme.darkTriangleGrad[0]}
                  stroke={isDark ? theme.lightTriangleStroke : theme.darkTriangleStroke}
                  strokeWidth="0.6"
                />
              </g>
            );
          })}
          {/* Sample Checkers */}
          <circle cx="94" cy="8" r="4.2" fill="#f5efe6" stroke={theme.accentColor} strokeWidth="0.8" />
          <circle cx="94" cy="17" r="4.2" fill="#f5efe6" stroke={theme.accentColor} strokeWidth="0.8" />
          <circle cx="8" cy="52" r="4.2" fill="#1c1917" stroke={theme.accentColor} strokeWidth="0.8" />
          <circle cx="8" cy="43" r="4.2" fill="#1c1917" stroke={theme.accentColor} strokeWidth="0.8" />
        </svg>
      </div>
    </div>
  );
};

export const ThemeSelectorModal: React.FC<ThemeSelectorModalProps> = ({
  isOpen,
  activeThemeId,
  activeDiceSkinId,
  unlockedThemes,
  unlockedDiceSkins,
  inventoryTea = 0,
  currentStoryLevel = 1,
  onSelectTheme,
  onSelectDiceSkin,
  onUnlockThemeWithTea,
  onUnlockDiceSkinWithTea,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'board' | 'dice'>('board');

  if (!isOpen) return null;

  const themesList = Object.values(THEMES);
  const diceSkinsList = Object.values(DICE_SKINS);

  const getBossLabel = (storyLevel?: number) => {
    if (!storyLevel) return null;
    const boss = STORY_BOSSES.find(b => b.level === storyLevel);
    return boss ? `${boss.name} «${boss.nickname}» (Рівень ${storyLevel}/7)` : `Рівень ${storyLevel}/7`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm select-none animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="relative w-full max-w-lg bg-stone-950 border border-amber-900/60 rounded-2xl shadow-2xl overflow-hidden text-amber-50 flex flex-col max-h-[88dvh] animate-slide-up"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-amber-900/40 bg-stone-900/80">
          <div className="flex items-center gap-2">
            <Palette className="w-5 h-5 text-amber-400" />
            <h2 className="text-base sm:text-lg font-serif font-bold text-amber-100">
              Гардероб і Магазин скінів
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              soundManager.playButtonClick();
              onClose();
            }}
            aria-label="Закрити магазин"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-amber-200/70 hover:text-amber-100 hover:bg-amber-900/40 active:scale-95 transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs: Дошка vs Костяшки */}
        <div className="grid grid-cols-2 gap-2 p-3 bg-stone-900/50 border-b border-stone-800">
          <button
            type="button"
            onClick={() => {
              soundManager.playButtonClick();
              setActiveTab('board');
            }}
            className={`min-h-[44px] py-2 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              activeTab === 'board'
                ? 'bg-amber-700 text-amber-50 shadow-md border border-amber-500/60'
                : 'text-stone-300 hover:text-amber-200 bg-stone-900/80 border border-stone-800'
            }`}
          >
            <Palette className="w-4 h-4 text-amber-300" />
            <span>Дошки ({themesList.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundManager.playButtonClick();
              setActiveTab('dice');
            }}
            className={`min-h-[44px] py-2 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              activeTab === 'dice'
                ? 'bg-amber-700 text-amber-50 shadow-md border border-amber-500/60'
                : 'text-stone-300 hover:text-amber-200 bg-stone-900/80 border border-stone-800'
            }`}
          >
            <Dices className="w-4 h-4 text-amber-300" />
            <span>Костяшки ({diceSkinsList.length})</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-5 space-y-3 overflow-y-auto flex-1">
          {activeTab === 'board'
            ? themesList.map(t => {
                const isSelected = t.id === activeThemeId;
                const isUnlocked = unlockedThemes.includes(t.id) || Boolean(t.unlockedByDefault);
                const bossLabel = getBossLabel(t.storyLevelUnlock);
                const cost = t.costInTea || 0;
                const teaPct = cost > 0 ? Math.min(100, Math.round((inventoryTea / cost) * 100)) : 100;

                return (
                  <div
                    key={t.id}
                    className={`p-3.5 rounded-xl border flex flex-col gap-2.5 transition-all ${
                      isSelected
                        ? 'ring-2 ring-amber-400 bg-amber-950/40 border-amber-500/80 shadow-md'
                        : isUnlocked
                        ? 'bg-stone-900/65 border-stone-800 hover:border-amber-700/60'
                        : 'bg-stone-900/35 border-stone-800/70'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <MiniBoardPreview theme={t} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-amber-100 leading-snug">
                            {t.name}
                          </h3>
                          {isSelected && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400 text-stone-950 text-[11px] font-black shrink-0">
                              <Check className="w-3 h-3 stroke-[3]" />
                              Активна
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-stone-300 line-clamp-2 mt-0.5 leading-snug">
                          {t.subtitle}
                        </p>
                      </div>
                    </div>

                    {!isUnlocked && (
                      <div className="p-2 rounded-lg bg-black/45 border border-stone-800 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="text-amber-300 flex items-center gap-1">
                            <Lock className="w-3.5 h-3.5 shrink-0" />
                            {bossLabel ? `Сюжет: ${bossLabel}` : 'Відкривається за чай у магазині'}
                          </span>
                          {cost > 0 && (
                            <span className="font-mono text-amber-200 shrink-0">
                              {Math.min(inventoryTea, cost)}/{cost} ☕
                            </span>
                          )}
                        </div>
                        {cost > 0 && (
                          <div className="w-full h-1.5 rounded-full bg-stone-900 overflow-hidden">
                            <div
                              className="h-full bg-amber-400 transition-all duration-300"
                              style={{ width: `${teaPct}%` }}
                            />
                          </div>
                        )}
                      </div>
                    )}

                    {/* Action Row (>=44px button separated from preview) */}
                    <div className="flex items-center justify-end gap-2">
                      {isSelected ? (
                        <div className="text-xs text-amber-300 font-semibold flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Встановлено на ігровому столі</span>
                        </div>
                      ) : isUnlocked ? (
                        <button
                          type="button"
                          onClick={() => {
                            soundManager.playButtonClick();
                            onSelectTheme(t.id);
                          }}
                          className="min-h-[44px] px-4 rounded-xl bg-amber-500/20 hover:bg-amber-500 hover:text-stone-950 text-amber-200 text-xs font-bold border border-amber-500/50 active:scale-95 transition-all cursor-pointer"
                        >
                          Обрати дошку
                        </button>
                      ) : onUnlockThemeWithTea && cost > 0 ? (
                        <button
                          type="button"
                          disabled={inventoryTea < cost}
                          onClick={() => {
                            soundManager.playButtonClick();
                            onUnlockThemeWithTea(t.id, cost);
                          }}
                          className="min-h-[44px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-black shadow disabled:opacity-40 disabled:bg-stone-800 disabled:text-stone-400 active:scale-95 transition-all cursor-pointer"
                        >
                          Купити за {cost} ☕
                        </button>
                      ) : (
                        <span className="text-xs text-stone-400">
                          Поточний прогрес: рівень {currentStoryLevel}/7
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            : diceSkinsList.map(s => {
                const isSelected = s.id === activeDiceSkinId;
                const isUnlocked = unlockedDiceSkins.includes(s.id) || s.unlockedByDefault;
                const bossLabel = getBossLabel(s.storyLevelUnlock);
                const cost = s.costInTea || 0;
                const teaPct = cost > 0 ? Math.min(100, Math.round((inventoryTea / cost) * 100)) : 100;

                return (
                  <div
                    key={s.id}
                    className={`p-3.5 rounded-xl border flex flex-col gap-2.5 transition-all ${
                      isSelected
                        ? 'ring-2 ring-amber-400 bg-amber-950/40 border-amber-500/80 shadow-md'
                        : isUnlocked
                        ? 'bg-stone-900/65 border-stone-800 hover:border-amber-700/60'
                        : 'bg-stone-900/35 border-stone-800/70'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {/* Realistic Mini Dice Pair (1 & 4) */}
                      <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                        <div
                          className={`w-8 h-8 rounded-[6px] border ${s.border} flex items-center justify-center shadow-md`}
                          style={{ background: s.faceBg, boxShadow: s.shadow }}
                        >
                          <div className={`w-2.5 h-2.5 rounded-full ${s.oneDotColor} shadow-inner`} />
                        </div>
                        <div
                          className={`w-8 h-8 rounded-[6px] border ${s.border} flex items-center justify-center shadow-md`}
                          style={{ background: s.faceBg, boxShadow: s.shadow }}
                        >
                          <div className="w-4 h-4 grid grid-cols-2 grid-rows-2 gap-1 items-center justify-center">
                            <div className={`w-1.5 h-1.5 rounded-full ${s.dotColor}`} />
                            <div className={`w-1.5 h-1.5 rounded-full ${s.dotColor}`} />
                            <div className={`w-1.5 h-1.5 rounded-full ${s.dotColor}`} />
                            <div className={`w-1.5 h-1.5 rounded-full ${s.dotColor}`} />
                          </div>
                        </div>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-amber-100 leading-snug">
                            {s.name}
                          </h3>
                          {isSelected && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400 text-stone-950 text-[11px] font-black shrink-0">
                              <Check className="w-3 h-3 stroke-[3]" />
                              Активні
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-stone-300 line-clamp-2 mt-0.5 leading-snug">
                          {s.subtitle}
                        </p>
                      </div>
                    </div>

                    {!isUnlocked && (
                      <div className="p-2 rounded-lg bg-black/45 border border-stone-800 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="text-amber-300 flex items-center gap-1">
                            <Lock className="w-3.5 h-3.5 shrink-0" />
                            {bossLabel ? `Сюжет: ${bossLabel}` : 'Відкривається за чай у магазині'}
                          </span>
                          {cost > 0 && (
                            <span className="font-mono text-amber-200 shrink-0">
                              {Math.min(inventoryTea, cost)}/{cost} ☕
                            </span>
                          )}
                        </div>
                        {cost > 0 && (
                          <div className="w-full h-1.5 rounded-full bg-stone-900 overflow-hidden">
                            <div
                              className="h-full bg-amber-400 transition-all duration-300"
                              style={{ width: `${teaPct}%` }}
                            />
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-end gap-2">
                      {isSelected ? (
                        <div className="text-xs text-amber-300 font-semibold flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Вибрані для кидків</span>
                        </div>
                      ) : isUnlocked ? (
                        <button
                          type="button"
                          onClick={() => {
                            soundManager.playButtonClick();
                            onSelectDiceSkin(s.id);
                          }}
                          className="min-h-[44px] px-4 rounded-xl bg-amber-500/20 hover:bg-amber-500 hover:text-stone-950 text-amber-200 text-xs font-bold border border-amber-500/50 active:scale-95 transition-all cursor-pointer"
                        >
                          Обрати костяшки
                        </button>
                      ) : onUnlockDiceSkinWithTea && cost > 0 ? (
                        <button
                          type="button"
                          disabled={inventoryTea < cost}
                          onClick={() => {
                            soundManager.playButtonClick();
                            onUnlockDiceSkinWithTea(s.id, cost);
                          }}
                          className="min-h-[44px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-black shadow disabled:opacity-40 disabled:bg-stone-800 disabled:text-stone-400 active:scale-95 transition-all cursor-pointer"
                        >
                          Купити за {cost} ☕
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-amber-900/40 bg-stone-900/80 flex items-center justify-between">
          <div className="text-xs sm:text-sm text-stone-300">
            Ваш запас чаю: <span className="text-amber-300 font-bold">{inventoryTea} ☕</span>
          </div>
          <button
            type="button"
            onClick={() => {
              soundManager.playButtonClick();
              onClose();
            }}
            className="min-h-[44px] px-5 text-sm font-black text-stone-950 bg-amber-400 hover:bg-amber-300 rounded-xl active:scale-95 transition-all cursor-pointer"
          >
            Готово
          </button>
        </div>
      </div>
    </div>
  );
};
