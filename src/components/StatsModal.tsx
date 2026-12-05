import React from 'react';
import { X, Trophy, Flame, RotateCcw, Clock } from 'lucide-react';
import { GameStats } from '../types/nardi';
import { soundManager } from '../utils/audio';

interface StatsModalProps {
  isOpen: boolean;
  stats: GameStats;
  onResetStats: () => void;
  onClose: () => void;
}

const formatAvgTime = (seconds?: number): string => {
  if (!seconds || seconds <= 0) return '—';
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return m > 0 ? `${m} хв ${s} с` : `${s} с`;
};

export const StatsModal: React.FC<StatsModalProps> = ({
  isOpen,
  stats,
  onResetStats,
  onClose,
}) => {
  if (!isOpen) return null;

  const winRate =
    stats.gamesPlayed > 0
      ? Math.round((stats.whiteWins / stats.gamesPlayed) * 100)
      : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm select-none animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="relative w-full max-w-md bg-stone-950 border border-amber-900/60 rounded-2xl shadow-2xl overflow-hidden text-amber-50 animate-slide-up"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-amber-900/40 bg-stone-900/70">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <h2 className="text-base sm:text-lg font-serif font-bold text-amber-100">
              Статистика партій
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              soundManager.playButtonClick();
              onClose();
            }}
            aria-label="Закрити статистику"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-amber-200/70 hover:text-amber-100 hover:bg-amber-900/40 active:scale-95 transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stats Grid */}
        <div className="p-5 space-y-3">
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="p-3 bg-stone-900/80 rounded-xl border border-amber-900/30">
              <div className="text-2xl font-bold font-mono text-amber-100 tabular-nums">
                {stats.gamesPlayed}
              </div>
              <div className="text-xs text-amber-200/75 mt-0.5">Зіграно партій</div>
            </div>

            <div className="p-3 bg-stone-900/80 rounded-xl border border-amber-900/30">
              <div className="text-2xl font-bold font-mono text-emerald-400 tabular-nums">
                {winRate}%
              </div>
              <div className="text-xs text-amber-200/75 mt-0.5">Відсоток перемог</div>
            </div>

            <div className="p-3 bg-stone-900/80 rounded-xl border border-amber-900/30">
              <div className="text-2xl font-bold font-mono text-amber-300 tabular-nums">
                {stats.whiteWins}
              </div>
              <div className="text-xs text-amber-200/75 mt-0.5">Перемог Білих</div>
            </div>

            <div className="p-3 bg-stone-900/80 rounded-xl border border-amber-900/30">
              <div className="text-2xl font-bold font-mono text-stone-300 tabular-nums">
                {stats.blackWins}
              </div>
              <div className="text-xs text-amber-200/75 mt-0.5">Перемог Чорних</div>
            </div>

            <div className="p-3 bg-stone-900/80 rounded-xl border border-amber-900/30">
              <div className="text-2xl font-bold font-mono text-amber-400 tabular-nums">
                {stats.marsWins}
              </div>
              <div className="text-xs text-amber-200/75 mt-0.5">Перемог Марсом</div>
            </div>

            <div className="p-3 bg-stone-900/80 rounded-xl border border-amber-900/30 flex flex-col items-center justify-center">
              <div className="flex items-center gap-1 text-2xl font-bold font-mono text-orange-400 tabular-nums">
                <Flame className="w-5 h-5 text-orange-500 fill-orange-500" />
                <span>{stats.bestStreak}</span>
              </div>
              <div className="text-xs text-amber-200/75 mt-0.5">Краща серія</div>
            </div>
          </div>

          {/* Average Match Duration */}
          <div className="p-3.5 bg-stone-900/80 rounded-xl border border-amber-900/30 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-amber-100 font-semibold">
              <Clock className="w-4 h-4 text-amber-400" />
              <span>Середній час партії</span>
            </div>
            <span className="text-base font-mono font-bold text-amber-300 tabular-nums">
              {formatAvgTime(stats.averageGameSeconds)}
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-amber-900/40 bg-stone-900/60 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              soundManager.playButtonClick();
              onResetStats();
            }}
            className="min-h-[44px] px-2 text-xs text-red-400 hover:text-red-300 transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Скинути статистику</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundManager.playButtonClick();
              onClose();
            }}
            className="min-h-[44px] px-5 text-sm font-black text-stone-950 bg-amber-400 hover:bg-amber-300 rounded-xl active:scale-95 transition-all cursor-pointer"
          >
            Закрити
          </button>
        </div>
      </div>
    </div>
  );
};
