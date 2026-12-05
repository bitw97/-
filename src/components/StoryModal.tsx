import React, { useState, useRef } from 'react';
import { X, Trophy, ShoppingBag, CheckCircle2, Lock, Flame, ChevronDown, ChevronUp } from 'lucide-react';
import { STORY_BOSSES, StoryBoss, StoryProgress } from '../types/story';
import { soundManager } from '../utils/audio';

interface StoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  progress: StoryProgress;
  onStartLevel: (boss: StoryBoss) => void;
  onBuyItem: (itemType: 'chifir' | 'lucky_die' | 'ebonite_beads') => void;
}

export const StoryModal: React.FC<StoryModalProps> = ({
  isOpen,
  onClose,
  progress,
  onStartLevel,
  onBuyItem,
}) => {
  const [activeTab, setActiveTab] = useState<'campaign' | 'shop'>('campaign');
  const dossierRef = useRef<HTMLDivElement | null>(null);
  const [selectedBoss, setSelectedBoss] = useState<StoryBoss>(() => {
    const cur = STORY_BOSSES.find(b => b.level === progress.currentLevel);
    return cur || STORY_BOSSES[0];
  });
  const [expandedBossId, setExpandedBossId] = useState<string | null>(() => {
    const cur = STORY_BOSSES.find(b => b.level === progress.currentLevel);
    return cur ? cur.id : STORY_BOSSES[0].id;
  });

  if (!isOpen) return null;

  const debtRemaining = Math.max(0, progress.debtTotal - progress.debtPaid);
  const debtPercent = Math.min(100, Math.round((progress.debtPaid / progress.debtTotal) * 100));

  const diffLabels: Record<string, string> = {
    easy: 'Легкий',
    medium: 'Середній',
    hard: 'Майстер',
  };

  const handleStartGame = (boss: StoryBoss) => {
    soundManager.playGuitarChords();
    soundManager.triggerHaptic('success');
    onStartLevel(boss);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md select-none overflow-y-auto animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="relative w-full max-w-3xl rounded-2xl bg-gradient-to-b from-stone-900 via-amber-950/80 to-stone-950 border-2 border-amber-600/50 shadow-2xl overflow-hidden flex flex-col max-h-[92dvh] animate-slide-up"
      >
        {/* Header Bar */}
        <div className="px-4 py-3 border-b border-amber-800/40 flex items-center justify-between bg-black/40">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-2xl shrink-0">🎲</span>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-serif font-black tracking-wide text-amber-200 truncate">
                СЮЖЕТ: ШЛЯХ СТУДЕНТА
              </h2>
              <p className="text-xs text-amber-300/85 truncate">
                7 авторитетів • Виграй дошки й «Кістяні Костяшки»
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundManager.playButtonClick();
              onClose();
            }}
            aria-label="Закрити сюжет"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-amber-300/80 hover:text-amber-100 hover:bg-amber-900/40 active:scale-95 transition-all cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Visual 7-Step Progression Ladder + Debt Meter */}
        <div className="px-4 py-2.5 bg-stone-950/90 border-b border-amber-900/30 space-y-2.5">
          {/* 7-step ladder */}
          <div className="flex items-center justify-between gap-1">
            {STORY_BOSSES.map((b, i) => {
              const isUnlocked = progress.unlockedLevels.includes(b.level);
              const isCompleted = progress.completedLevels.includes(b.level);
              const isCurrent = selectedBoss.level === b.level;
              return (
                <React.Fragment key={b.id}>
                  <button
                    type="button"
                    disabled={!isUnlocked}
                    onClick={() => {
                      if (!isUnlocked) return;
                      soundManager.playButtonClick();
                      setSelectedBoss(b);
                      setExpandedBossId(b.id);
                    }}
                    title={`${b.level}. ${b.name} «${b.nickname}»`}
                    className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full font-mono text-xs font-black flex items-center justify-center border-2 transition-all shrink-0 ${
                      isCompleted
                        ? 'bg-emerald-600 border-emerald-400 text-stone-950 cursor-pointer'
                        : isCurrent && isUnlocked
                        ? 'bg-amber-400 border-amber-200 text-stone-950 scale-110 shadow cursor-pointer'
                        : isUnlocked
                        ? 'bg-stone-800 border-amber-500/60 text-amber-200 cursor-pointer'
                        : 'bg-stone-950 border-stone-800 text-stone-600 cursor-not-allowed'
                    }`}
                  >
                    {isCompleted ? '✓' : b.level}
                  </button>
                  {i < STORY_BOSSES.length - 1 && (
                    <div
                      className={`h-1 flex-1 rounded-full ${
                        isCompleted ? 'bg-emerald-500' : 'bg-stone-800'
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            {/* Debt Progress */}
            <div className="w-full sm:w-1/2 flex flex-col gap-1">
              <div className="flex justify-between items-center text-xs font-mono">
                <span className="text-red-400 font-bold flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-red-500" />
                  Борг:
                </span>
                <span className="text-amber-200 font-bold">
                  {debtRemaining.toLocaleString()} грн ({debtPercent}% сплачено)
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-stone-900 border border-amber-900/50 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-red-600 via-amber-500 to-emerald-500 transition-all duration-500"
                  style={{ width: `${debtPercent}%` }}
                />
              </div>
            </div>

            {/* Player Stash */}
            <div className="flex items-center justify-around sm:justify-end gap-3 text-xs font-mono text-amber-200 bg-stone-900/90 px-3 py-1.5 rounded-xl border border-amber-700/30">
              <span title="Пачки чаю">☕ {progress.inventory.tea}</span>
              <span title="Цигарки">🚬 {progress.inventory.cigarettes}</span>
              <span title="Згущене молоко">🥛 {progress.inventory.condensedMilk}</span>
              <span title="Авторитет" className="text-amber-400 font-bold">
                ⭐ {progress.inventory.reputation}
              </span>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-amber-900/30 bg-black/20">
          <button
            type="button"
            onClick={() => {
              soundManager.playButtonClick();
              setActiveTab('campaign');
            }}
            className={`flex-1 min-h-[44px] py-2 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors border-b-2 cursor-pointer ${
              activeTab === 'campaign'
                ? 'border-amber-400 text-amber-200 bg-amber-950/30'
                : 'border-transparent text-stone-400 hover:text-amber-300'
            }`}
          >
            <Trophy className="w-4 h-4" />
            <span>Авторитети (7)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundManager.playButtonClick();
              setActiveTab('shop');
            }}
            className={`flex-1 min-h-[44px] py-2 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors border-b-2 cursor-pointer ${
              activeTab === 'shop'
                ? 'border-amber-400 text-amber-200 bg-amber-950/30'
                : 'border-transparent text-stone-400 hover:text-amber-300'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Катранний Базар</span>
          </button>
        </div>

        {/* Tab 1: Campaign Map & Expandable Non-Truncated Boss Cards */}
        {activeTab === 'campaign' && (
          <div className="flex-1 overflow-y-auto p-3 sm:p-4 flex flex-col md:flex-row gap-4">
            {/* Left Column: 7 Boss list (tap to expand full bio!) */}
            <div className="w-full md:w-1/2 flex flex-col gap-2">
              {STORY_BOSSES.map(boss => {
                const isUnlocked = progress.unlockedLevels.includes(boss.level);
                const isCompleted = progress.completedLevels.includes(boss.level);
                const isSelected = selectedBoss.id === boss.id;
                const isExpanded = expandedBossId === boss.id;

                return (
                  <div
                    key={boss.id}
                    className={`rounded-xl border transition-all overflow-hidden ${
                      !isUnlocked
                        ? 'opacity-50 bg-stone-950/60 border-stone-800'
                        : isSelected
                        ? 'bg-gradient-to-r from-amber-950/90 to-stone-900 border-amber-400 shadow-lg'
                        : 'bg-stone-900/65 border-amber-900/40'
                    }`}
                  >
                    <div
                      onClick={() => {
                        if (!isUnlocked) return;
                        soundManager.playButtonClick();
                        setSelectedBoss(boss);
                        setExpandedBossId(prev => (prev === boss.id ? null : boss.id));
                      }}
                      className={`p-3 flex items-center justify-between gap-2.5 ${
                        isUnlocked ? 'cursor-pointer' : 'cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div
                          className="w-11 h-11 rounded-lg flex items-center justify-center text-2xl border shadow-inner shrink-0 overflow-hidden relative"
                          style={{ borderColor: boss.accentColor, backgroundColor: 'rgba(0,0,0,0.5)' }}
                        >
                          {isUnlocked ? (
                            boss.avatarUrl ? (
                              <img
                                src={boss.avatarUrl}
                                alt={boss.nickname}
                                className="w-full h-full object-cover object-center"
                              />
                            ) : (
                              <span>{boss.avatarEmoji}</span>
                            )
                          ) : (
                            <Lock className="w-4 h-4 text-stone-500" />
                          )}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-sm font-serif font-bold text-amber-100">
                              {boss.level}. {boss.name} «{boss.nickname}»
                            </span>
                            {isCompleted && (
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                            )}
                          </div>
                          <span className="text-xs text-stone-300 leading-snug">
                            {boss.location} • {boss.status}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {isUnlocked ? (
                          <>
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                handleStartGame(boss);
                              }}
                              className="min-h-[44px] px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-black uppercase tracking-wider flex items-center gap-1 shadow active:scale-95 transition-all cursor-pointer"
                            >
                              <span>⚔️</span>
                              <span>Грати</span>
                            </button>
                            <span className="text-amber-300/70 p-1">
                              {isExpanded ? (
                                <ChevronUp className="w-4 h-4" />
                              ) : (
                                <ChevronDown className="w-4 h-4" />
                              )}
                            </span>
                          </>
                        ) : (
                          <span className="text-xs font-mono px-2 py-1 rounded bg-black/50 text-stone-500 border border-stone-800">
                            Закрито
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Inline Non-Truncated Expanded Bio for Mobile Tap */}
                    {isUnlocked && isExpanded && (
                      <div className="px-3 pb-3 pt-2 border-t border-amber-900/30 bg-black/35 space-y-2 text-xs md:hidden">
                        <p className="italic text-amber-200 leading-relaxed">“{boss.quoteIntro}”</p>
                        <div className="p-2 rounded-lg bg-amber-950/40 border border-amber-700/30 text-amber-100">
                          <span className="font-bold text-amber-300">Механіка — {boss.mechanicTitle}: </span>
                          <span className="text-stone-200">{boss.mechanicDesc}</span>
                        </div>
                        <div className="text-stone-300">
                          <strong className="text-stone-400">Ставка:</strong> {boss.stakes}
                        </div>
                        <div className="text-emerald-300">
                          <strong className="text-stone-400">Нагорода:</strong> {boss.rewardText}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Right Column (Desktop Dossier) */}
            <div
              ref={dossierRef}
              className="hidden md:flex w-full md:w-1/2 p-4 rounded-xl bg-black/50 border border-amber-700/40 flex-col justify-between"
            >
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className="w-16 h-16 rounded-2xl flex items-center justify-center text-4xl border-2 shadow-xl shrink-0 overflow-hidden relative"
                    style={{ borderColor: selectedBoss.accentColor, backgroundColor: 'rgba(0,0,0,0.8)' }}
                  >
                    {selectedBoss.avatarUrl ? (
                      <img
                        src={selectedBoss.avatarUrl}
                        alt={selectedBoss.nickname}
                        className="w-full h-full object-cover object-center"
                      />
                    ) : (
                      <span>{selectedBoss.avatarEmoji}</span>
                    )}
                  </div>
                  <div className="flex flex-col">
                    <h3 className="text-base font-serif font-black text-amber-100">
                      {selectedBoss.name} «{selectedBoss.nickname}»
                    </h3>
                    <span className="text-xs text-amber-400 font-medium">
                      {selectedBoss.location} — {selectedBoss.status}
                    </span>
                    <span className="text-xs text-stone-400">
                      Складність: <strong className="text-amber-300">{diffLabels[selectedBoss.difficulty]}</strong>
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-700/30 text-amber-200 text-sm italic leading-relaxed">
                  “{selectedBoss.quoteIntro}”
                </div>

                <div className="p-2.5 rounded-xl bg-stone-900/90 border border-amber-600/35 text-xs space-y-1">
                  <div className="font-bold text-amber-300">
                    ⚡ Особлива механіка: {selectedBoss.mechanicTitle}
                  </div>
                  <p className="text-stone-200 leading-relaxed">{selectedBoss.mechanicDesc}</p>
                </div>

                <div className="flex flex-col gap-2 text-xs">
                  <div className="flex items-start justify-between gap-2 text-stone-300 border-b border-amber-900/30 pb-1.5">
                    <span className="text-stone-400 shrink-0">Ставка:</span>
                    <span className="font-semibold text-amber-200 text-right">{selectedBoss.stakes}</span>
                  </div>
                  <div className="flex items-start justify-between gap-2 text-stone-300">
                    <span className="text-stone-400 shrink-0">Нагорода:</span>
                    <span className="font-semibold text-emerald-400 text-right">{selectedBoss.rewardText}</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-amber-800/30">
                <button
                  type="button"
                  onClick={() => handleStartGame(selectedBoss)}
                  className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:from-amber-400 hover:to-yellow-300 text-stone-950 font-black text-sm uppercase tracking-wider shadow-xl flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer"
                >
                  <span>🎲</span>
                  <span>Грати проти «{selectedBoss.nickname}»</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Katran Bazaar (Upgrades) */}
        {activeTab === 'shop' && (
          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
            <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-600/40 text-amber-200 text-xs sm:text-sm">
              <strong>Підпільний базар:</strong> Обмінюйте виграний чай та цигарки на підсилення перед партією з босами.
            </div>

            <div className="p-3.5 rounded-xl bg-stone-900/80 border border-amber-800/40 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="text-3xl">☕</span>
                <div>
                  <h4 className="text-sm font-bold text-amber-100">Міцний Чифір на смолі</h4>
                  <p className="text-xs text-stone-300">
                    Підсвічує доступні ходи та допомагає краще тримати концентрацію.
                  </p>
                  <span className="text-xs text-amber-400 font-mono">
                    {progress.inventory.activePerks.chifirFocus ? 'Активовано' : 'Ціна: 4 пачки чаю'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                disabled={progress.inventory.tea < 4 || progress.inventory.activePerks.chifirFocus}
                onClick={() => onBuyItem('chifir')}
                className="min-h-[44px] px-3.5 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-stone-950 text-xs font-black shrink-0 transition-colors cursor-pointer"
              >
                {progress.inventory.activePerks.chifirFocus ? 'Куплено' : 'Заварити (4 ☕)'}
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-stone-900/80 border border-amber-800/40 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="text-3xl">🎲</span>
                <div>
                  <h4 className="text-sm font-bold text-amber-100">Фартова Костяшка із різьбою</h4>
                  <p className="text-xs text-stone-300">
                    Дозволяє один раз за партію перекинути невдалий кидок костяшок.
                  </p>
                  <span className="text-xs text-amber-400 font-mono">
                    {progress.inventory.activePerks.luckyRerollUsed ? 'Використано' : 'Ціна: 6 цигарок'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                disabled={progress.inventory.cigarettes < 6}
                onClick={() => onBuyItem('lucky_die')}
                className="min-h-[44px] px-3.5 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-stone-950 text-xs font-black shrink-0 transition-colors cursor-pointer"
              >
                Купити (6 🚬)
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-stone-900/80 border border-amber-800/40 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="text-3xl">📿</span>
                <div>
                  <h4 className="text-sm font-bold text-amber-100">Ебонітові чотки авторитета</h4>
                  <p className="text-xs text-stone-300">
                    Дають +50% до здобутого авторитету за кожну перемогу над босом.
                  </p>
                  <span className="text-xs text-amber-400 font-mono">
                    {progress.inventory.activePerks.eboniteBeads ? 'Одягнено' : 'Ціна: 10 цигарок'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                disabled={progress.inventory.cigarettes < 10 || progress.inventory.activePerks.eboniteBeads}
                onClick={() => onBuyItem('ebonite_beads')}
                className="min-h-[44px] px-3.5 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-stone-950 text-xs font-black shrink-0 transition-colors cursor-pointer"
              >
                {progress.inventory.activePerks.eboniteBeads ? 'Одягнено' : 'Дістати (10 🚬)'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
