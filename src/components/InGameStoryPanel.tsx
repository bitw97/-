import React, { useState, useEffect } from 'react';
import { StoryBoss, PlayerInventory } from '../types/story';
import { soundManager } from '../utils/audio';

export type BossSpecialAction =
  | 'shush_svistok'
  | 'saw_parkan'
  | 'accuse_magnit'
  | 'bribe_kum'
  | 'beads_grosmeister';

interface InGameStoryPanelProps {
  boss: StoryBoss;
  inventory: PlayerInventory;
  onTaunt: (action: 'cough' | 'table_knock' | 'phrase') => void;
  onBossSpecialAction?: (action: BossSpecialAction) => void;
  bossSpeech: string;
  isAIThinking: boolean;
  distractedTurns?: number;
  bossStatusLabel?: string | null;
  highlightMagnitCatch?: boolean;
  specialUsedInMatch?: boolean;
}

export const InGameStoryPanel: React.FC<InGameStoryPanelProps> = ({
  boss,
  inventory,
  onTaunt,
  onBossSpecialAction,
  bossSpeech,
  isAIThinking,
  distractedTurns = 0,
  bossStatusLabel = null,
  highlightMagnitCatch = false,
  specialUsedInMatch = false,
}) => {
  const [cooldownSec, setCooldownSec] = useState<number>(0);
  const [expandQuote, setExpandQuote] = useState<boolean>(false);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const id = window.setInterval(() => {
      setCooldownSec(prev => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [cooldownSec]);

  const triggerTaunt = (action: 'cough' | 'table_knock' | 'phrase') => {
    if (cooldownSec > 0) return;
    if (action === 'cough') {
      soundManager.playCough();
      soundManager.triggerHaptic('light');
    } else if (action === 'table_knock') {
      soundManager.playTableKnock();
      soundManager.triggerHaptic('medium');
    } else {
      soundManager.playButtonClick();
      soundManager.triggerHaptic('light');
    }
    setCooldownSec(8);
    onTaunt(action);
  };

  const triggerSpecial = (action: BossSpecialAction) => {
    if (cooldownSec > 0 && action !== 'accuse_magnit') return;
    if (action === 'accuse_magnit') {
      soundManager.playAccusation();
      soundManager.triggerHaptic('warning');
    } else if (action === 'saw_parkan' || action === 'bribe_kum') {
      soundManager.playBossSignatureSound(boss.specialTrait);
      soundManager.triggerHaptic('medium');
    } else {
      soundManager.playButtonClick();
      soundManager.triggerHaptic('light');
    }
    setCooldownSec(9);
    onBossSpecialAction?.(action);
  };

  const quote = bossSpeech || boss.quoteIntro;

  const renderBossActionButton = () => {
    if (boss.id === 'svistok') {
      return (
        <button
          type="button"
          disabled={cooldownSec > 0 || specialUsedInMatch}
          onClick={() => triggerSpecial('shush_svistok')}
          title="Заткнути Васі рота (+5 авторитету)"
          className="min-h-[40px] px-2.5 rounded-lg bg-amber-600/85 hover:bg-amber-500 disabled:opacity-45 border border-amber-300/60 text-stone-950 text-xs font-black active:scale-95 transition-all cursor-pointer whitespace-nowrap"
        >
          {specialUsedInMatch ? '🤐 Замовк' : '🤫 Цить!'}
        </button>
      );
    }

    if (boss.id === 'parkan') {
      return (
        <button
          type="button"
          disabled={cooldownSec > 0 || specialUsedInMatch}
          onClick={() => triggerSpecial('saw_parkan')}
          title="Збити Гріші ритм побудови стін (раз за партію)"
          className="min-h-[40px] px-2.5 rounded-lg bg-purple-700/85 hover:bg-purple-600 disabled:opacity-45 border border-purple-400/60 text-white text-xs font-black active:scale-95 transition-all cursor-pointer whitespace-nowrap"
        >
          {specialUsedInMatch ? '✓ Підпиляно' : '🪚 Підпиляти'}
        </button>
      );
    }

    if (boss.id === 'magnit') {
      return (
        <button
          type="button"
          disabled={cooldownSec > 0 && !highlightMagnitCatch}
          onClick={() => triggerSpecial('accuse_magnit')}
          title="Спіймати Русіка на підкручених костяшках"
          className={`min-h-[40px] px-2.5 rounded-lg disabled:opacity-45 border text-white text-xs font-black active:scale-95 transition-all cursor-pointer whitespace-nowrap ${
            highlightMagnitCatch
              ? 'bg-red-600 hover:bg-red-500 border-yellow-300 ring-2 ring-yellow-400 animate-pulse shadow-lg'
              : 'bg-red-800/80 hover:bg-red-700 border-red-400/70'
          }`}
        >
          🚨 Фуфло!
        </button>
      );
    }

    if (boss.id === 'kum') {
      return (
        <button
          type="button"
          disabled={specialUsedInMatch || inventory.cigarettes < 2}
          onClick={() => triggerSpecial('bribe_kum')}
          title="Дати 2 цигарки Куму, щоб скасувати перекидання «На ребро»"
          className="min-h-[40px] px-2.5 rounded-lg bg-rose-700 hover:bg-rose-600 disabled:opacity-45 border border-rose-400/70 text-white text-xs font-black active:scale-95 transition-all cursor-pointer whitespace-nowrap"
        >
          {specialUsedInMatch ? '🤝 Домовлено' : '🚬 Хабар (2)'}
        </button>
      );
    }

    if (boss.id === 'grosmeister') {
      return (
        <button
          type="button"
          disabled={specialUsedInMatch}
          onClick={() => triggerSpecial('beads_grosmeister')}
          title="Постукати чотками на повагу перед Смотрящим"
          className="min-h-[40px] px-2.5 rounded-lg bg-amber-500/85 hover:bg-amber-400 disabled:opacity-45 border border-amber-200/70 text-stone-950 text-xs font-black active:scale-95 transition-all cursor-pointer whitespace-nowrap"
        >
          {specialUsedInMatch ? '🤝 Повага' : '📿 Чотки'}
        </button>
      );
    }

    return null;
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-2 py-1.5 rounded-xl bg-gradient-to-r from-stone-950/95 via-amber-950/75 to-stone-950/95 border border-amber-600/40 shadow-lg select-none">
      {/* Compact opponent bar */}
      <div className="flex items-center justify-between gap-2 min-w-0">
        {/* Avatar + Name + Level */}
        <div className="flex items-center gap-2 min-w-0 shrink-0">
          <div
            className="w-9 h-9 rounded-lg border-2 flex items-center justify-center text-lg shadow shrink-0 overflow-hidden relative"
            style={{
              borderColor: boss.accentColor,
              backgroundColor: 'rgba(0,0,0,0.65)',
            }}
          >
            {boss.avatarUrl ? (
              <img
                src={boss.avatarUrl}
                alt={boss.nickname}
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <span>{boss.avatarEmoji}</span>
            )}
            {isAIThinking && (
              <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-amber-400 animate-ping" />
            )}
          </div>
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1">
              <span className="text-xs font-serif font-bold text-amber-100 truncate max-w-[95px] sm:max-w-[160px]">
                «{boss.nickname}»
              </span>
              <span className="text-[11px] text-amber-300 font-mono">
                {boss.level}/7
              </span>
              {distractedTurns > 0 && (
                <span className="text-[11px] px-1.5 rounded bg-emerald-950/90 border border-emerald-500/50 text-emerald-300 font-bold">
                  Збитий ({distractedTurns})
                </span>
              )}
              {bossStatusLabel && (
                <span className="text-[11px] px-1.5 rounded bg-amber-950/90 border border-amber-500/40 text-amber-200 font-semibold hidden sm:inline">
                  {bossStatusLabel}
                </span>
              )}
            </div>
            <div className="text-[11px] font-mono text-amber-300/85 truncate">
              ☕{inventory.tea} 🚬{inventory.cigarettes} ⭐{inventory.reputation}
            </div>
          </div>
        </div>

        {/* Concise quote (tap to expand) */}
        <button
          type="button"
          onClick={() => setExpandQuote(prev => !prev)}
          title={quote}
          className={`min-w-0 flex-1 text-left px-2 py-1 rounded-lg bg-stone-900/90 border border-amber-500/35 text-amber-200 text-xs italic cursor-pointer ${
            expandQuote ? 'whitespace-normal leading-snug' : 'truncate'
          }`}
        >
          “{quote}”
        </button>

        {/* Compact Action Buttons */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={cooldownSec > 0}
            onClick={() => triggerTaunt('cough')}
            title="Кашлянути, щоб збити фокус боса"
            className="min-h-[40px] min-w-[40px] px-2 rounded-lg bg-amber-950/60 hover:bg-amber-900/70 disabled:opacity-45 border border-amber-700/40 text-amber-200 text-xs font-bold active:scale-95 transition-all cursor-pointer"
          >
            {cooldownSec > 0 ? `${cooldownSec}с` : '🗣️'}
          </button>

          <button
            type="button"
            disabled={cooldownSec > 0}
            onClick={() => triggerTaunt('table_knock')}
            title="Стукнути по столу, щоб збити концентрацію боса"
            className="min-h-[40px] min-w-[40px] px-2 rounded-lg bg-amber-950/60 hover:bg-amber-900/70 disabled:opacity-45 border border-amber-700/40 text-amber-200 text-xs font-bold active:scale-95 transition-all cursor-pointer"
          >
            ✊
          </button>

          <button
            type="button"
            disabled={cooldownSec > 0}
            onClick={() => triggerTaunt('phrase')}
            title="Підколоти суперника"
            className="min-h-[40px] min-w-[40px] px-2 rounded-lg bg-amber-950/60 hover:bg-amber-900/70 disabled:opacity-45 border border-amber-700/40 text-amber-200 text-xs font-bold active:scale-95 transition-all cursor-pointer hidden md:inline-flex items-center justify-center"
          >
            💬
          </button>

          {renderBossActionButton()}
        </div>
      </div>
    </div>
  );
};
