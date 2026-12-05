import React from 'react';
import { X, Gift, Target, Award, CheckCircle2 } from 'lucide-react';
import { soundManager } from '../utils/audio';

export interface DailyMission {
  id: string;
  title: string;
  target: number;
  progress: number;
  rewardTea: number;
  claimed: boolean;
}

export interface AchievementItem {
  id: string;
  title: string;
  desc: string;
  unlocked: boolean;
}

interface MissionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  dailyBonusAvailable: boolean;
  onClaimDailyBonus: () => void;
  missions: DailyMission[];
  onClaimMission: (missionId: string) => void;
  achievements: AchievementItem[];
  inventoryTea: number;
}

export const MissionsModal: React.FC<MissionsModalProps> = ({
  isOpen,
  onClose,
  dailyBonusAvailable,
  onClaimDailyBonus,
  missions,
  onClaimMission,
  achievements,
  inventoryTea,
}) => {
  const [tab, setTab] = React.useState<'daily' | 'achievements'>('daily');

  if (!isOpen) return null;

  const unlockedCount = achievements.filter(a => a.unlocked).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl bg-gradient-to-b from-stone-900 to-stone-950 border border-amber-600/40 shadow-2xl text-amber-50 flex flex-col max-h-[88dvh] overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-amber-900/40 bg-stone-900/80">
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-amber-400" />
            <h2 className="text-base sm:text-lg font-serif font-bold text-amber-100">
              Бонуси, Місії та Досягнення
            </h2>
          </div>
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

        {/* Tabs */}
        <div className="grid grid-cols-2 gap-2 p-3 bg-stone-900/50 border-b border-stone-800">
          <button
            type="button"
            onClick={() => {
              soundManager.playButtonClick();
              setTab('daily');
            }}
            className={`min-h-[44px] rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              tab === 'daily'
                ? 'bg-amber-600 text-stone-950 shadow'
                : 'bg-stone-900 text-stone-300 border border-stone-800'
            }`}
          >
            <Gift className="w-4 h-4" />
            <span>Щодня</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundManager.playButtonClick();
              setTab('achievements');
            }}
            className={`min-h-[44px] rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              tab === 'achievements'
                ? 'bg-amber-600 text-stone-950 shadow'
                : 'bg-stone-900 text-stone-300 border border-stone-800'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>Досягнення ({unlockedCount}/{achievements.length})</span>
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-3 flex-1">
          {tab === 'daily' ? (
            <>
              {/* Daily Tea Bonus */}
              <div className="p-4 rounded-xl bg-gradient-to-r from-amber-950/70 via-stone-900 to-amber-950/70 border border-amber-500/50 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-2xl shrink-0">
                    ☕
                  </div>
                  <div>
                    <div className="text-sm font-bold text-amber-100">Щоденний чай</div>
                    <div className="text-xs text-stone-300">
                      +3 пачки чаю раз на день для магазину скінів
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!dailyBonusAvailable}
                  onClick={() => {
                    onClaimDailyBonus();
                  }}
                  className={`min-h-[44px] px-4 rounded-xl text-xs font-black shrink-0 transition-all active:scale-95 ${
                    dailyBonusAvailable
                      ? 'bg-amber-400 hover:bg-amber-300 text-stone-950 shadow-md cursor-pointer'
                      : 'bg-stone-800 text-stone-400 border border-stone-700 cursor-not-allowed'
                  }`}
                >
                  {dailyBonusAvailable ? 'Забрати +3' : 'Отримано'}
                </button>
              </div>

              <div className="text-xs font-bold uppercase tracking-wider text-amber-400/90 pt-1">
                Щоденні місії (3)
              </div>

              {missions.map(m => {
                const done = m.progress >= m.target;
                const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
                return (
                  <div
                    key={m.id}
                    className="p-3.5 rounded-xl bg-stone-900/80 border border-stone-800 flex items-center justify-between gap-3"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-bold text-stone-100">{m.title}</div>
                      <div className="flex items-center gap-2 mt-1.5">
                        <div className="flex-1 h-2 rounded-full bg-stone-950 overflow-hidden border border-stone-800">
                          <div
                            className="h-full bg-amber-400 transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-xs font-mono text-amber-300 shrink-0">
                          {Math.min(m.progress, m.target)}/{m.target}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!done || m.claimed}
                      onClick={() => onClaimMission(m.id)}
                      className={`min-h-[44px] px-3 rounded-xl text-xs font-bold shrink-0 transition-all active:scale-95 ${
                        m.claimed
                          ? 'bg-emerald-950/60 border border-emerald-700/40 text-emerald-300 cursor-default'
                          : done
                          ? 'bg-amber-400 hover:bg-amber-300 text-stone-950 cursor-pointer'
                          : 'bg-stone-800 text-stone-400 border border-stone-700 cursor-not-allowed'
                      }`}
                    >
                      {m.claimed ? 'Забрано' : `+${m.rewardTea} ☕`}
                    </button>
                  </div>
                );
              })}
            </>
          ) : (
            <div className="space-y-2.5">
              {achievements.map(a => (
                <div
                  key={a.id}
                  className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                    a.unlocked
                      ? 'bg-amber-950/35 border-amber-500/50'
                      : 'bg-stone-900/50 border-stone-800 opacity-70'
                  }`}
                >
                  <div>
                    <div className="text-sm font-bold text-amber-100">{a.title}</div>
                    <div className="text-xs text-stone-300">{a.desc}</div>
                  </div>
                  {a.unlocked ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                  ) : (
                    <span className="text-xs font-mono text-stone-500 shrink-0">Закрито</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-amber-900/40 bg-stone-900/80 flex items-center justify-between">
          <span className="text-xs text-stone-300">
            У вас: <strong className="text-amber-300">{inventoryTea} ☕ чаю</strong>
          </span>
          <button
            type="button"
            onClick={() => {
              soundManager.playButtonClick();
              onClose();
            }}
            className="min-h-[44px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-black active:scale-95 transition-all cursor-pointer"
          >
            Закрити
          </button>
        </div>
      </div>
    </div>
  );
};
